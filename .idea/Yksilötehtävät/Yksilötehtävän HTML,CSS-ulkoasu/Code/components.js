export const createRestaurantRow = (restaurant, onSelect) => {
    const tr = document.createElement('tr');

    const nameTd = document.createElement('td');
    nameTd.textContent = restaurant.name;

    const cityTd = document.createElement('td');
    cityTd.textContent = restaurant.city;

    const addressTd = document.createElement('td');
    addressTd.textContent = restaurant.address;

    const companyTd = document.createElement('td');
    companyTd.textContent = restaurant.company;

    tr.append(nameTd, cityTd, addressTd, companyTd);

    // Kun riviä klikataan, kutsutaan onSelect-funktiota
    tr.addEventListener('click', () => onSelect(restaurant));

    return tr;
};

