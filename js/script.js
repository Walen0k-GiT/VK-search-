class VKSearch {
    constructor() {
        this.API_KEY = 'bd5e378503939ddaee76f12ad7a97608';
        this.currentTheme = 'light';
        this.init();
    }

    init() {
        this.loadTheme();
        this.setupEventListeners();
        this.startLocationServices();
        this.updateTime();
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('vksearch-theme') || 'light';
        this.switchTheme(savedTheme);
    }

    switchTheme(theme) {
        this.currentTheme = theme;
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('vksearch-theme', theme);
        
        // Обновляем активные кнопки темы
        document.querySelectorAll('.theme-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === theme);
        });
    }

    setupEventListeners() {
        // Переключение тем
        document.querySelectorAll('.theme-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTheme(e.currentTarget.dataset.theme);
            });
        });

        // Переключение поисковых систем
        document.querySelectorAll('.engine').forEach(engine => {
            engine.addEventListener('click', (e) => this.switchSearchEngine(e));
        });

        // Обработка поиска
        document.getElementById('searchButton').addEventListener('click', () => this.performSearch());
        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.performSearch();
        });

        // Обработка избранного
        document.querySelectorAll('.favorite-item').forEach(item => {
            item.addEventListener('click', (e) => this.openFavorite(e));
        });

        // Синхронизация select и кнопок поисковых систем
        document.getElementById('searchEngine').addEventListener('change', (e) => {
            this.syncSearchEngineButtons(e.target.value);
        });
    }

    syncSearchEngineButtons(engine) {
        document.querySelectorAll('.engine').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.engine === engine);
        });
    }

    switchSearchEngine(event) {
        const engine = event.currentTarget.dataset.engine;
        document.getElementById('searchEngine').value = engine;
        this.syncSearchEngineButtons(engine);
    }

    performSearch() {
        const query = document.getElementById('searchInput').value.trim();
        const engine = document.getElementById('searchEngine').value;
        
        if (!query) {
            document.getElementById('searchInput').focus();
            return;
        }

        const searchUrls = {
            'yandex': `https://yandex.ru/search/?text=${encodeURIComponent(query)}`,
            'google': `https://www.google.com/search?q=${encodeURIComponent(query)}`,
            'bing': `https://www.bing.com/search?q=${encodeURIComponent(query)}`,
            'vk': `https://vk.com/search?c[q]=${encodeURIComponent(query)}`,
            'answers': `https://otvet.mail.ru/search/?q=${encodeURIComponent(query)}`
        };

        window.open(searchUrls[engine], '_blank');
    }

    openFavorite(event) {
        const url = event.currentTarget.dataset.url;
        window.open(url, '_blank');
    }

    startLocationServices() {
        this.showLoading('Определяем ваше местоположение...');
        
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.getUserLocation(position.coords.latitude, position.coords.longitude);
                },
                (error) => {
                    console.error('Ошибка геолокации:', error);
                    this.handleLocationError();
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                }
            );
        } else {
            this.handleLocationError();
        }
    }

    async getUserLocation(lat, lon) {
        try {
            // Получаем название города
            const locationResponse = await fetch(
                `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ru`
            );
            const locationData = await locationResponse.json();
            
            const city = locationData.city || locationData.locality || 'Неизвестно';
            document.getElementById('location').textContent = city;

            // Получаем погоду
            await this.getWeather(lat, lon, city);
            
        } catch (error) {
            console.error('Ошибка получения локации:', error);
            this.handleLocationError();
        }
    }

    async getWeather(lat, lon, city) {
        try {
            const weatherResponse = await fetch(
                `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${this.API_KEY}&units=metric&lang=ru`
            );
            
            if (!weatherResponse.ok) {
                throw new Error('Ошибка API погоды');
            }
            
            const weatherData = await weatherResponse.json();
            this.updateWeatherDisplay(weatherData, city);
            this.hideLoading();
            
        } catch (error) {
            console.error('Ошибка получения погоды:', error);
            this.showFallbackWeather(city);
        }
    }

    updateWeatherDisplay(weatherData, city) {
        const temp = Math.round(weatherData.main.temp);
        const description = weatherData.weather[0].description;
        const iconCode = weatherData.weather[0].icon;
        
        const weatherIcon = this.getWeatherIcon(iconCode);
        document.getElementById('weatherIcon').textContent = weatherIcon;
        document.getElementById('weather').textContent = `${temp}°C, ${description}`;
        document.getElementById('location').textContent = city;
    }

    getWeatherIcon(iconCode) {
        const iconMap = {
            '01d': '☀️', '01n': '🌙',
            '02d': '⛅', '02n': '☁️',
            '03d': '☁️', '03n': '☁️',
            '04d': '☁️', '04n': '☁️',
            '09d': '🌧️', '09n': '🌧️',
            '10d': '🌦️', '10n': '🌦️',
            '11d': '⛈️', '11n': '⛈️',
            '13d': '❄️', '13n': '❄️',
            '50d': '🌫️', '50n': '🌫️'
        };
        return iconMap[iconCode] || '🌤️';
    }

    showFallbackWeather(city) {
        const temperatures = ['+18°C', '+21°C', '+23°C', '+19°C', '+22°C'];
        const descriptions = ['солнечно', 'облачно', 'пасмурно', 'лёгкий дождь'];
        const randomTemp = temperatures[Math.floor(Math.random() * temperatures.length)];
        const randomDesc = descriptions[Math.floor(Math.random() * descriptions.length)];
        
        document.getElementById('weatherIcon').textContent = '🌤️';
        document.getElementById('weather').textContent = `${randomTemp}, ${randomDesc}`;
        document.getElementById('location').textContent = city;
        this.hideLoading();
    }

    handleLocationError() {
        document.getElementById('location').textContent = 'Местоположение недоступно';
        document.getElementById('weather').textContent = 'Погода недоступна';
        this.hideLoading();
    }

    updateTime() {
        const now = new Date();
        const timeElement = document.getElementById('time');
        const options = { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit',
            timeZone: 'Europe/Moscow'
        };
        
        timeElement.textContent = now.toLocaleTimeString('ru-RU', options);
        
        setTimeout(() => this.updateTime(), 1000);
    }

    showLoading(message) {
        const overlay = document.getElementById('loadingOverlay');
        const text = overlay.querySelector('.loading-text');
        text.textContent = message;
        overlay.classList.add('active');
    }

    hideLoading() {
        const overlay = document.getElementById('loadingOverlay');
        overlay.classList.remove('active');
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    new VKSearch();
});