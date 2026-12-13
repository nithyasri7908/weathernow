PROJECT: SKYCAST – SMART WEATHER INTELLIGENCE DASHBOARD

Act as a senior UI/UX designer, frontend developer, and JavaScript engineer. Build a complete, professional, visually stunning, fully functional real-time weather intelligence web application named "SKYCAST".

The application must be suitable for a professional internship project submission and demonstrate advanced JavaScript, asynchronous programming, RESTful API integration, JSON processing, and responsive web design.

1. DESIGN AND USER EXPERIENCE

Create a premium weather dashboard inspired by modern SaaS applications.

Design requirements:

- Modern glassmorphism UI with subtle gradients.
- Professional typography and attractive spacing.
- Dynamic weather backgrounds based on weather conditions.
- Smooth transitions, hover effects, and micro-animations.
- Beautiful weather icons and visual indicators.
- Light and dark mode toggle.
- Fully responsive mobile-first layout.
- Desktop sidebar or navigation and mobile-friendly navigation.
- Consistent color system and reusable CSS variables.

2. DASHBOARD HOME

Create an interactive dashboard containing:

- Application logo and SKYCAST branding.
- Search bar with city autocomplete suggestions.
- Current city and country.
- Current date and local time.
- Large current temperature display.
- Weather condition and description.
- Weather condition icon.
- Feels-like temperature.
- Humidity percentage.
- Wind speed and direction.
- Atmospheric pressure.
- Visibility.
- UV index where available.
- Sunrise and sunset times.
- Weather information cards.

3. RESTFUL API INTEGRATION

Use free public Open-Meteo APIs without requiring an API key.

Geocoding API:
https://geocoding-api.open-meteo.com/v1/search

Weather API:
https://api.open-meteo.com/v1/forecast

Requirements:

- Use the JavaScript Fetch API.
- Implement async/await.
- Fetch geographical coordinates from the city name.
- Use latitude and longitude to retrieve weather data.
- Process nested JSON responses correctly.
- Dynamically update the UI with API results.
- Use appropriate weather codes to display weather descriptions and icons.
- Handle API errors, invalid city names, network failures and empty responses.
- Show a loading animation while fetching data.
- Prevent duplicate or unnecessary requests.
- Never display fake weather data as real API data.

4. WEATHER FORECAST

Create:

- Hourly weather forecast.
- 7-day weather forecast.
- Daily maximum and minimum temperatures.
- Weather condition icons.
- Rain probability where available.
- Wind information.

Use actual forecast data returned by the API.

5. CITY SEARCH AND MANAGEMENT

Implement:

- Search weather by city name.
- Search suggestions using geocoding API.
- Enter key search functionality.
- Recent search history.
- Favourite cities.
- Quick city switching.
- Proper messages for invalid city names.

Store favourite cities and recent searches using localStorage.

6. ADVANCED JAVASCRIPT FUNCTIONALITY

Demonstrate the following concepts:

- Fetch API.
- Promises.
- Async/Await.
- RESTful API requests.
- JSON parsing.
- DOM manipulation.
- Event handling.
- Error handling using try/catch.
- Loading and error states.
- LocalStorage.
- Modular JavaScript functions.
- Dynamic rendering of API responses.

7. ADDITIONAL DASHBOARD FEATURES

Include:

- Weather overview.
- Air quality section only if a suitable real API is integrated.
- Favourite locations.
- Recent searches.
- Temperature unit conversion between Celsius and Fahrenheit.
- Refresh weather button.
- Responsive navigation.
- Current location weather using browser geolocation only after user permission.
- Helpful empty states and error messages.

8. RESPONSIVE DESIGN

Ensure perfect layouts for:

- Mobile phones.
- Tablets.
- Laptops.
- Desktop monitors.

Use CSS Grid, Flexbox and mobile-first media queries.

9. SOURCE CODE STRUCTURE

Organize the project into clean, maintainable files.

Use:

- index.html
- css/style.css
- js/script.js
- assets/ for icons and images if required.

If using a framework or build tool, maintain the correct project structure and include all required configuration files.

10. PERFORMANCE AND ACCESSIBILITY

- Use semantic HTML5.
- Add accessible labels and keyboard navigation.
- Optimize images and assets.
- Avoid unnecessary API requests.
- Add meaningful error messages.
- Ensure buttons and controls work correctly.
- Avoid console errors.

11. TESTING AND VALIDATION

Before completing the project, verify:

1. Search for Chennai and display actual weather data.
2. Search for other cities.
3. Handle invalid city names.
4. Verify API failure handling.
5. Check hourly forecast.
6. Check 7-day forecast.
7. Test Celsius/Fahrenheit conversion.
8. Test favourite cities.
9. Test localStorage persistence after refresh.
10. Test light and dark mode.
11. Test mobile, tablet and desktop layouts.
12. Verify that all buttons and interactive elements work.

12. FINAL DELIVERABLE

Generate a complete working application, not a static UI mockup.

Ensure all required source files are generated and connected correctly.

Do not use hardcoded weather values. Fetch live weather information from the actual APIs.

Do not leave placeholder buttons, incomplete sections, TODO comments, or non-functional features.

Fix any errors found during implementation and verify the final application.

The final result should look like a premium, production-quality weather intelligence platform suitable for internship evaluation.

PROJECT TITLE: SKYCAST – SMART WEATHER INTELLIGENCE DASHBOARD.
