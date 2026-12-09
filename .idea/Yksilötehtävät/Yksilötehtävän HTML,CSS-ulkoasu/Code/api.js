const BASE_URL = 'https://media2.edu.metropolia.fi/restaurant/api/v1';

export const fetchData = async (endpoint, options = {}) => {
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, options);
        if (!response.ok) {
            throw new Error(`HTTP-virhe: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('API-virhe:', error);
        throw error;
    }
};

export const getRestaurants = () => fetchData('/restaurants');
export const getDailyMenu = (id, lang = 'fi') => fetchData(`/restaurants/daily/${id}/${lang}`);
export const getWeeklyMenu = (id, lang = 'fi') => fetchData(`/restaurants/weekly/${id}/${lang}`);