import { getRestaurants, getDailyMenu, getWeeklyMenu } from './api.js';
import { createRestaurantRow } from './components.js';

let allRestaurants = [];
let selectedRestaurantId = null;

// DOM-elementit
const tbody = document.getElementById('restaurant-tbody');
const statusMessage = document.getElementById('status-message');
const modal = document.getElementById('menu-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const modalTitle = document.getElementById('modal-restaurant-name');
const modalInfo = document.getElementById('modal-restaurant-info');
const menuContent = document.getElementById('menu-content');
const dailyBtn = document.getElementById('daily-menu-btn');
const weeklyBtn = document.getElementById('weekly-menu-btn');

// Ladataan ravintolat, kun sivu latautuu
document.addEventListener('DOMContentLoaded', async () => {
    try {
        statusMessage.textContent = 'Ladataan ravintoloita...';
        allRestaurants = await getRestaurants();

        statusMessage.style.display = 'none';
        initCityFilter(allRestaurants); // Täytetään kaupunkivalikko heti datan saavuttua
        renderRestaurants(allRestaurants);
    } catch (error) {
        statusMessage.textContent = 'Ravintoloiden lataus epäonnistui. Tarkista verkkoyhteys.';
    }
});

// Renderöidään ravintolat taulukkoon
const renderRestaurants = (restaurants) => {
    tbody.innerHTML = '';
    restaurants.forEach(restaurant => {
        const row = createRestaurantRow(restaurant, (rest) => openRestaurantModal(rest));
        tbody.appendChild(row);
    });
};

// Avataan modaali ja näytetään ravintolan tiedot
const openRestaurantModal = async (restaurant) => {
    selectedRestaurantId = restaurant._id;
    modalTitle.textContent = restaurant.name;
    modalInfo.textContent = `${restaurant.address}, ${restaurant.city} (${restaurant.company})`;

    // Näytetään oletuksena päivän lista
    await loadDailyMenu(selectedRestaurantId);

    modal.showModal();
};

// Haetaan ja näytetään päivän ruokalista
const loadDailyMenu = async (id) => {
    menuContent.innerHTML = '<p>Ladataan päivän ruokalistaa...</p>';
    try {
        const data = await getDailyMenu(id);
        if (!data.courses || data.courses.length === 0) {
            menuContent.innerHTML = '<p>Ei ruokalistaa saatavilla tälle päivälle.</p>';
            return;
        }

        const ul = document.createElement('ul');
        data.courses.forEach(course => {
            const li = document.createElement('li');
            li.innerHTML = `<strong>${course.name}</strong> - ${course.price || 'Hinta ei tiedossa'} <span class="diet">(${course.diets ? course.diets.join(', ') : ''})</span>`;
            ul.appendChild(li);
        });
        menuContent.innerHTML = '';
        menuContent.appendChild(ul);
    } catch (error) {
        menuContent.innerHTML = '<p>Ruokalistan lataus epäonnistui.</p>';
    }
};

// Haetaan ja näytetään viikon ruokalista
const loadWeeklyMenu = async (id) => {
    menuContent.innerHTML = '<p>Ladataan viikon ruokalistaa...</p>';
    try {
        const data = await getWeeklyMenu(id);
        if (!data.days || data.days.length === 0) {
            menuContent.innerHTML = '<p>Ei viikon ruokalistaa saatavilla.</p>';
            return;
        }

        const container = document.createElement('div');
        data.days.forEach(day => {
            const dayHeader = document.createElement('h3');
            dayHeader.textContent = day.date;
            container.appendChild(dayHeader);

            const ul = document.createElement('ul');
            day.courses.forEach(course => {
                const li = document.createElement('li');
                li.innerHTML = `<strong>${course.name}</strong> - ${course.price || ''}`;
                ul.appendChild(li);
            });
            container.appendChild(ul);
        });

        menuContent.innerHTML = '';
        menuContent.appendChild(container);
    } catch (error) {
        menuContent.innerHTML = '<p>Viikon ruokalistan lataus epäonnistui.</p>';
    }
};

// Modaalin napit
closeModalBtn.addEventListener('click', () => modal.close());
dailyBtn.addEventListener('click', () => {
    if (selectedRestaurantId) loadDailyMenu(selectedRestaurantId);
});
weeklyBtn.addEventListener('click', () => {
    if (selectedRestaurantId) loadWeeklyMenu(selectedRestaurantId);
});

// Kaupunkisuodattimen elementti ja logiikka
const cityFilter = document.getElementById('city-filter');

const initCityFilter = (restaurants) => {
    // Haetaan kaikki kaupungit, poistetaan tuplakappaleet Set-rakenteella ja järjestetään aakkosiin
    const cities = [...new Set(restaurants.map(r => r.city))].sort();

    cities.forEach(city => {
        if (city) {
            const option = document.createElement('option');
            option.value = city;
            option.textContent = city;
            cityFilter.appendChild(option);
        }
    });
};

cityFilter.addEventListener('change', (e) => {
    const selectedCity = e.target.value;
    if (selectedCity === '') {
        renderRestaurants(allRestaurants);
    } else {
        const filtered = allRestaurants.filter(r => r.city === selectedCity);
        renderRestaurants(filtered);
    }
});

// Etäisyyden laskenta kahden koordinaatin välillä (Haversine-kaava)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Maapallon säde kilometreinä
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Etäisyys kilometreinä
};

// Nappi lähimmän ravintolan etsimiseen
const nearestBtn = document.getElementById('nearest-btn');
nearestBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
        alert('Selaimesti ei tue geolokaatiota.');
        return;
    }

    statusMessage.textContent = 'Haetaan sijaintiasi...';
    statusMessage.style.display = 'block';

    navigator.geolocation.getCurrentPosition((position) => {
        const userLat = position.coords.latitude;
        const userLon = position.coords.longitude;
        statusMessage.style.display = 'none';

        let closest = null;
        let minDistance = Infinity;

        allRestaurants.forEach(restaurant => {
            // Tarkistetaan, että ravintolalla on koordinaatit
            if (restaurant.location && restaurant.location.coordinates) {
                // API palauttaa koordinaatit muodossa [longitude, latitude]
                const [lon, lat] = restaurant.location.coordinates;
                const dist = calculateDistance(userLat, userLon, lat, lon);
                if (dist < minDistance) {
                    minDistance = dist;
                    closest = restaurant;
                }
            }
        });

        if (closest) {
            // Näytetään kaikki ravintolat ja nostetaan lähin esiin
            renderRestaurants(allRestaurants);

            // Etsitään taulukosta oikea rivi ja lisätään luokka
            const rows = tbody.querySelectorAll('tr');
            rows.forEach(row => {
                if (row.textContent.includes(closest.name)) {
                    row.classList.add('closest-restaurant');
                    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            });
        } else {
            alert('Lähimpää ravintolaa ei voitu laskea.');
        }
    }, () => {
        statusMessage.style.display = 'none';
        alert('Sijainnin haku epäonnistui tai evättiin.');
    });
});
