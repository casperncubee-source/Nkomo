// OpenWeatherMap API Configuration
const API_KEY = 'b6fd43953d13a6ff44c9a4c41a8be062'; // Free tier API key
const BASE_URL = 'https://api.openweathermap.org/data/2.5';
const GEOCODING_URL = 'https://api.openweathermap.org/geo/1.0';

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const loadingSpinner = document.getElementById('loadingSpinner');
const errorMessage = document.getElementById('errorMessage');
const searchHistory = document.getElementById('searchHistory');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadWeatherForCity('London');
    loadSearchHistory();
    setupEventListeners();
    updateCurrentDate();
});

// Setup event listeners
function setupEventListeners() {
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
}

// Handle search
function handleSearch() {
    const city = searchInput.value.trim();
    if (city) {
        loadWeatherForCity(city);
        searchInput.value = '';
    }
}

// Load weather for a city
async function loadWeatherForCity(city) {
    try {
        showLoading(true);
        hideError();

        // Get coordinates from city name
        const coords = await getCoordinates(city);
        if (!coords) return;

        // Fetch weather data
        const weatherData = await fetchWeatherData(coords.lat, coords.lon);
        
        // Display data
        displayCurrentWeather(weatherData.current, coords);
        displayHourlyForecast(weatherData.hourly);
        displayDailyForecast(weatherData.daily);
        displayAdditionalInfo(weatherData.current);

        // Save to history
        addToSearchHistory(coords.name);

        showLoading(false);
    } catch (error) {
        console.error('Error loading weather:', error);
        showError('Failed to load weather data. Please try again.');
        showLoading(false);
    }
}

// Get coordinates from city name
async function getCoordinates(city) {
    try {
        const response = await fetch(
            `${GEOCODING_URL}/direct?q=${city}&limit=1&appid=${API_KEY}`
        );
        const data = await response.json();

        if (data.length === 0) {
            showError(`City "${city}" not found. Please try another city.`);
            return null;
        }

        return {
            lat: data[0].lat,
            lon: data[0].lon,
            name: data[0].name,
            country: data[0].country
        };
    } catch (error) {
        console.error('Error getting coordinates:', error);
        showError('Error fetching city data.');
        return null;
    }
}

// Fetch weather data
async function fetchWeatherData(lat, lon) {
    const response = await fetch(
        `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
    );
    const currentData = await response.json();

    // Fetch forecast data
    const forecastResponse = await fetch(
        `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
    );
    const forecastData = await forecastResponse.json();

    return {
        current: currentData,
        hourly: forecastData.list.slice(0, 8), // Next 24 hours (3-hour intervals)
        daily: forecastData.list.filter((item, index) => index % 8 === 0) // Daily forecast
    };
}

// Display current weather
function displayCurrentWeather(data, coords) {
    const temp = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);
    const description = data.weather[0].main;
    const icon = data.weather[0].icon;

    document.getElementById('cityName').textContent = `${coords.name}, ${coords.country}`;
    document.getElementById('temperature').textContent = `${temp}°C`;
    document.getElementById('weatherDescription').textContent = description;
    document.getElementById('weatherIcon').src = `https://openweathermap.org/img/wn/${icon}@4x.png`;
    document.getElementById('humidity').textContent = `${data.main.humidity}%`;
    document.getElementById('windSpeed').textContent = `${data.wind.speed.toFixed(1)} m/s`;
    document.getElementById('pressure').textContent = `${data.main.pressure} hPa`;
    document.getElementById('visibility').textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    document.getElementById('feelsLike').textContent = `${feelsLike}°C`;
    document.getElementById('uvIndex').textContent = '--'; // UV Index not in free tier
}

// Display hourly forecast
function displayHourlyForecast(hourly) {
    const container = document.getElementById('hourlyForecast');
    container.innerHTML = '';

    hourly.forEach(item => {
        const date = new Date(item.dt * 1000);
        const temp = Math.round(item.main.temp);
        const icon = item.weather[0].icon;
        const rainChance = item.pop ? Math.round(item.pop * 100) : 0;

        const card = document.createElement('div');
        card.className = 'hourly-card';
        card.innerHTML = `
            <div class="time">${date.getHours()}:00</div>
            <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="weather">
            <div class="temp">${temp}°</div>
            <div class="rain-chance">💧 ${rainChance}%</div>
        `;
        container.appendChild(card);
    });
}

// Display daily forecast
function displayDailyForecast(daily) {
    const container = document.getElementById('dailyForecast');
    container.innerHTML = '';

    daily.forEach(item => {
        const date = new Date(item.dt * 1000);
        const maxTemp = Math.round(item.main.temp_max);
        const minTemp = Math.round(item.main.temp_min);
        const description = item.weather[0].main;
        const icon = item.weather[0].icon;
        const humidity = item.main.humidity;
        const windSpeed = item.wind.speed.toFixed(1);

        const card = document.createElement('div');
        card.className = 'daily-card';
        card.innerHTML = `
            <div class="date">${date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
            <div class="temp-range">
                <span class="max-temp">↑ ${maxTemp}°</span>
                <span class="min-temp">↓ ${minTemp}°</span>
            </div>
            <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="weather">
            <div class="description">${description}</div>
            <div class="extra-info">
                <div>💧 ${humidity}%</div>
                <div>💨 ${windSpeed} m/s</div>
            </div>
        `;
        container.appendChild(card);
    });
}

// Display additional info
function displayAdditionalInfo(data) {
    const sunrise = new Date(data.sys.sunrise * 1000);
    const sunset = new Date(data.sys.sunset * 1000);

    document.getElementById('sunrise').textContent = sunrise.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('sunset').textContent = sunset.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('windSpeedInfo').textContent = `${data.wind.speed.toFixed(1)} m/s`;
    document.getElementById('windGust').textContent = `${(data.wind.gust || data.wind.speed).toFixed(1)} m/s`;
    document.getElementById('windDirection').textContent = `${data.wind.deg || 0}°`;
    document.getElementById('rain').textContent = `${(data.rain?.['1h'] || 0).toFixed(1)} mm`;
    document.getElementById('snow').textContent = `${(data.snow?.['1h'] || 0).toFixed(1)} mm`;
    document.getElementById('clouds').textContent = `${data.clouds.all}%`;
}

// Update current date
function updateCurrentDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const today = new Date().toLocaleDateString('en-US', options);
    const dateElements = document.querySelectorAll('#currentDate');
    dateElements.forEach(el => el.textContent = today);
}

// Search history management
function addToSearchHistory(city) {
    let history = JSON.parse(localStorage.getItem('weatherHistory') || '[]');
    
    // Remove if already exists
    history = history.filter(item => item !== city);
    
    // Add to beginning
    history.unshift(city);
    
    // Keep only last 10
    history = history.slice(0, 10);
    
    localStorage.setItem('weatherHistory', JSON.stringify(history));
    loadSearchHistory();
}

function loadSearchHistory() {
    const history = JSON.parse(localStorage.getItem('weatherHistory') || '[]');
    const container = document.getElementById('searchHistory');
    
    if (history.length === 0) {
        container.innerHTML = '<p style="color: rgba(255,255,255,0.7);">No search history yet</p>';
        return;
    }

    container.innerHTML = '';
    history.forEach(city => {
        const item = document.createElement('div');
        item.className = 'history-item';
        item.textContent = city;
        item.addEventListener('click', () => loadWeatherForCity(city));
        container.appendChild(item);
    });
}

// UI Helper Functions
function showLoading(show) {
    if (show) {
        loadingSpinner.classList.add('active');
    } else {
        loadingSpinner.classList.remove('active');
    }
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('active');
    setTimeout(() => {
        errorMessage.classList.remove('active');
    }, 5000);
}

function hideError() {
    errorMessage.classList.remove('active');
}

console.log('Weather Dashboard loaded successfully');
