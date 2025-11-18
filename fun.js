document.addEventListener('DOMContentLoaded', function() {
    // کلید API شما
    const ApiKey = "a05e34922892815d9bf51e9e466803d2"; 
    
    // المان‌های DOM
    const cityInput = document.querySelector(".cityInput");
    const searchBtn = document.getElementById("searchBtn");
    const currentWeather = document.getElementById("currentWeather"); // ID اضافه شده در HTML
    const forecast = document.getElementById("forecast");             // ID اضافه شده در HTML
    const loading = document.getElementById("loading");               // ID اضافه شده در HTML
    const error = document.getElementById("error");                   // ID اضافه شده در HTML
    const initialCity = 'تهران';

    // تابع برای دریافت آیکون آب و هوا
    function getWeatherIcon(condition) {
        // نام‌های اصلی آب و هوا از OpenWeatherMap
        const icons = {
            'Clear': '☀️',
            'Clouds': '☁️',
            'Rain': '🌧️',
            'Drizzle': '🌦️',
            'Thunderstorm': '⛈️',
            'Snow': '❄️',
            'Mist': '🌫️',
            'Smoke': '🌫️',
            'Haze': '🌫️',
            'Dust': '🌫️',
            'Fog': '🌫️',
            'Sand': '🌫️',
            'Ash': '🌫️',
            'Squall': '💨',
            'Tornado': '🌪️'
        };
        
        return icons[condition] || '🌤️';
    }

    // تابع برای فرمت تاریخ شمسی
    function formatDate(timestamp) {
        const date = new Date(timestamp * 1000);
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        return date.toLocaleDateString('fa-IR', options);
    }

    // تابع اصلی برنامه آب و هوا
    async function weather_app(city) {
        if (!city) return;
        
        loading.style.display = 'block';
        error.style.display = 'none';
        
        try {
            // اضافه شدن lang=fa
            const weather_api = `https://api.openweathermap.org/data/2.5/weather?units=metric&q=${city}&appid=${ApiKey}&lang=fa`;
            const response = await axios.get(weather_api);
            const data = response.data;
            
            // نمایش اطلاعات فعلی
            currentWeather.innerHTML = `
                <h2 class="location">${data.name}, ${data.sys.country}</h2>
                <p class="date">${formatDate(data.dt)}</p>
                <div class="weather-icon">${getWeatherIcon(data.weather[0].main)}</div>
                <div class="temperature">${Math.round(data.main.temp)}°C</div>
                <div class="description">${data.weather[0].description}</div>
                <div class="details">
                    <div class="detail-item">
                        <div class="detail-value">${Math.round(data.main.feels_like)}°C</div>
                        <div class="detail-label">دمای احساسی</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-value">${data.main.humidity}%</div>
                        <div class="detail-label">رطوبت</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-value">${Math.round(data.wind.speed * 3.6)} km/h</div>
                        <div class="detail-label">سرعت باد</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-value">${data.main.pressure} hPa</div>
                        <div class="detail-label">فشار</div>
                    </div>
                </div>
            `;
            
            // دریافت پیش‌بینی ۵ روزه
            await getForecast(data.coord.lat, data.coord.lon);
            
        } catch (err) {
            currentWeather.innerHTML = `<p>برای شروع، نام یک شهر را جستجو کنید.</p>`;
            forecast.innerHTML = ``; // پاک کردن پیش‌بینی قبلی
            error.style.display = 'block';
            error.textContent = 'شهر مورد نظر یافت نشد. لطفاً نام شهر را بررسی کنید.';
            console.error('Error:', err);
        } finally {
            loading.style.display = 'none';
        }
    }

    // تابع برای دریافت پیش‌بینی ۵ روزه (بهبود یافته برای انتخاب دمای ظهر)
    async function getForecast(lat, lon) {
        try {
            // اضافه شدن lang=fa
            const forecast_api = `https://api.openweathermap.org/data/2.5/forecast?units=metric&lat=${lat}&lon=${lon}&appid=${ApiKey}&lang=fa`;
            const response = await axios.get(forecast_api);
            const data = response.data;
            
            const dailyForecasts = [];
            const seenDates = new Set();
            // دریافت تاریخ امروز به صورت میلادی
            const today = new Date().toLocaleDateString('en-US'); 

            for (const item of data.list) {
                const dateObj = new Date(item.dt * 1000);
                const dateStr = dateObj.toLocaleDateString('en-US');
                const hour = dateObj.getHours();

                // شرط: داده برای امروز نباشد
                // شرط: داده برای یک روز دیگر در لیست پیش‌بینی نباشد
                // شرط: ساعت داده بین ۱۲ تا ۱۵ (ظهر تا ۳ بعدازظهر) باشد
                if (dateStr !== today && !seenDates.has(dateStr) && hour >= 12 && hour <= 15) { 
                    dailyForecasts.push(item);
                    seenDates.add(dateStr);
                }
                
                if (dailyForecasts.length >= 5) {
                    break; 
                }
            }
            
            // در صورتی که ۵ روز کامل پیدا نشد، از هر چیزی که در دسترس است استفاده می‌کند
            if (dailyForecasts.length < 5) {
                // اگر ۵ داده کامل از ظهر پیدا نشد، به منطق اولیه (اولین داده هر روز) برمی‌گردد
                const fallbackForecasts = {};
                data.list.forEach(item => {
                    const date = new Date(item.dt * 1000).toLocaleDateString('en-US');
                    if (date !== today && !fallbackForecasts[date]) {
                        fallbackForecasts[date] = item;
                    }
                });
                // 5 روز اول (فارغ از ساعت) را به عنوان پشتیبان در نظر می‌گیرد
                const finalForecasts = Object.values(fallbackForecasts).slice(0, 5); 
                
                // در این حالت، برای جلوگیری از خالی ماندن صفحه، از finalForecasts استفاده می‌کند
                if (finalForecasts.length > 0) {
                    renderForecast(finalForecasts);
                } else {
                    forecast.innerHTML = '<p>پیش‌بینی آب و هوا در دسترس نیست</p>';
                }
            } else {
                renderForecast(dailyForecasts);
            }

        } catch (err) {
            console.error('Error fetching forecast:', err);
            forecast.innerHTML = '<p>پیش‌بینی آب و هوا در دسترس نیست</p>';
        }
    }

    function renderForecast(forecastItems) {
        forecast.innerHTML = forecastItems.map((item, index) => {
            const date = new Date(item.dt * 1000);
            const days = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
            // روز هفته را بر اساس تاریخ محلی نمایش می‌دهد
            const dayName = index === 0 ? 'فردا' : days[date.getDay()]; 
            
            return `
                <div class="forecast-item">
                    <div class="forecast-day">${dayName}</div>
                    <div class="forecast-icon">${getWeatherIcon(item.weather[0].main)}</div>
                    <div class="forecast-temp">${Math.round(item.main.temp)}°C</div>
                    <div class="forecast-desc">${item.weather[0].description}</div>
                </div>
            `;
        }).join('');
    }

    // رویداد کلیک برای جستجو
    searchBtn.addEventListener("click", function() {
        const city = cityInput.value.trim();
        if (city) {
            weather_app(city);
            cityInput.value = ""; // پاک کردن ورودی پس از جستجو
        }
    });

    // رویداد Enter برای جستجو
    cityInput.addEventListener("keypress", function(e) {
        if (e.key === "Enter") {
            searchBtn.click(); // فراخوانی رویداد کلیک
        }
    });

    // بارگذاری اولیه با شهر پیش‌فرض
    weather_app(initialCity); 
});