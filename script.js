
// API URLs
const GEOCODING_URL =
    "https://geocoding-api.open-meteo.com/v1/search";

const WEATHER_URL =
    "https://api.open-meteo.com/v1/forecast";


// Select HTML elements
const form = document.getElementById("search-form");
const cityInput = document.getElementById("city");
const searchButton = document.getElementById("search-button");
const status = document.getElementById("status");
const currentCard = document.getElementById("current-card");
const forecastGrid = document.getElementById("forecast-grid");


// Display status messages
function showStatus(message) {
    status.textContent = message;
}


// Convert weather codes into descriptions
function getWeatherDescription(code) {

    const descriptions = {
        0: "Clear sky",
        1: "Mainly clear",
        2: "Partly cloudy",
        3: "Overcast",
        45: "Fog",
        48: "Depositing rime fog",
        51: "Light drizzle",
        53: "Moderate drizzle",
        55: "Dense drizzle",
        61: "Slight rain",
        63: "Moderate rain",
        65: "Heavy rain",
        71: "Slight snowfall",
        73: "Moderate snowfall",
        75: "Heavy snowfall",
        80: "Rain showers",
        81: "Moderate rain showers",
        82: "Heavy rain showers",
        95: "Thunderstorm",
        96: "Thunderstorm with hail",
        99: "Heavy thunderstorm"
    };

    return descriptions[code] || "Unknown weather conditions";
}


// Find city using Geocoding API
async function findCity(name) {

    const url =
        GEOCODING_URL +
        "?name=" + encodeURIComponent(name) +
        "&count=1&language=en&format=json";

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("The city search service is not responding.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please check the spelling.");
    }

    const city = data.results[0];

    return {
        name: city.name,
        country: city.country || "",
        latitude: city.latitude,
        longitude: city.longitude
    };
}


// Fetch current weather and five-day forecast
async function getWeather(latitude, longitude) {

    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: "temperature_2m,weather_code",
        daily: "temperature_2m_max,temperature_2m_min,weather_code",
        forecast_days: "5",
        timezone: "auto"
    });

    const response = await fetch(WEATHER_URL + "?" + params);

    if (!response.ok) {
        throw new Error("Could not load weather forecast.");
    }

    return await response.json();
}


// Show current weather on the webpage
function renderCurrentWeather(city, weather) {

    currentCard.replaceChildren();

    const heading = document.createElement("h3");

    heading.textContent =
        city.name + ", " + city.country;

    const temperature = document.createElement("p");

    temperature.className = "current-temperature";

    temperature.textContent =
        weather.current.temperature_2m + "°C";

    const condition = document.createElement("p");

    condition.textContent =
        getWeatherDescription(weather.current.weather_code);

    currentCard.append(heading, temperature, condition);
}


// Show five-day forecast
function renderForecast(weather) {

    forecastGrid.replaceChildren();

    const daily = weather.daily;

    daily.time.forEach(function(date, index) {

        const card = document.createElement("article");

        card.className = "forecast-card";

        const day = document.createElement("h3");

        day.textContent = new Date(
            date + "T12:00:00"
        ).toLocaleDateString(undefined, {
            weekday: "short",
            day: "numeric",
            month: "short"
        });

        const condition = document.createElement("p");

        condition.textContent =
            getWeatherDescription(daily.weather_code[index]);

        const maximum = document.createElement("p");

        maximum.textContent =
            "Max: " + daily.temperature_2m_max[index] + "°C";

        const minimum = document.createElement("p");

        minimum.textContent =
            "Min: " + daily.temperature_2m_min[index] + "°C";

        card.append(day, condition, maximum, minimum);

        forecastGrid.append(card);

    });
}


// Search form event listener
form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const cityName = cityInput.value.trim();

    // Check empty input
    if (!cityName) {
        showStatus("Please enter a city name.");
        cityInput.focus();
        return;
    }

    // Show loading message
    searchButton.disabled = true;

    showStatus("Loading weather information...");

    currentCard.replaceChildren();
    forecastGrid.replaceChildren();

    try {

        // Find the city
        const city = await findCity(cityName);

        // Fetch its weather
        const weather = await getWeather(
            city.latitude,
            city.longitude
        );

        // Display results
        renderCurrentWeather(city, weather);

        renderForecast(weather);

        showStatus("Weather loaded successfully.");

        // Remember the last searched city
        try {
            localStorage.setItem("lastWeatherCity", city.name);
        } catch (storageError) {
            console.warn("Could not remember the city.");
        }

    } catch (error) {

        if (error instanceof TypeError) {

            showStatus(
                "Network problem. Check your internet connection."
            );

        } else {

            showStatus(error.message);

        }

    } finally {

        // Enable button again
        searchButton.disabled = false;

    }

});


// Remember and load the last searched city
try {

    const lastCity = localStorage.getItem("lastWeatherCity");

    if (lastCity) {

        cityInput.value = lastCity;

        form.requestSubmit();

    }

} catch (error) {

    console.warn("Could not load the last searched city.");

}
