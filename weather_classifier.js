// 1. CLASSIFICATION LOGIC
const ClassificationRules = {
    WIND_DIFF_THRESHOLD_MPH: 2,

    classifyTemperature: (fahrenheit) => {
        if (!Number.isFinite(fahrenheit)) return 'Unknown temperature';
        if (fahrenheit < 32) return 'Below freezing';
        if (fahrenheit === 32) return 'Freezing';
        return 'Above freezing';
    },

    classifyCloudCover: (percent) => {
        if (!Number.isFinite(percent)) return 'Unknown cloud cover';
        if (percent < 10) return 'Clear';
        if (percent < 30) return 'Few';
        if (percent < 55) return 'Scattered';
        if (percent < 85) return 'Broken';
        return 'Overcast';
    },

    classifyWindProfile: (speedSamples) => {
        if (!Array.isArray(speedSamples) || speedSamples.length === 0 || !speedSamples.every(Number.isFinite)) {
            return 'Insufficient wind data';
        }
        const diff = speedSamples[speedSamples.length - 1] - speedSamples[0];
        if (diff > ClassificationRules.WIND_DIFF_THRESHOLD_MPH) return 'Windier higher';
        if (diff < -ClassificationRules.WIND_DIFF_THRESHOLD_MPH) return 'Windier lower';
        return 'Mixed wind behavior';
    }
};

const padNumber = (value, length) => String(Math.trunc(value ?? 0)).padStart(length, '0');

// 2. UI MANAGEMENT
const ViewController = {
    // Cached DOM references - all elements must exist in the HTML markup.
    elements: {},
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    
    // Initialize elements - call this when DOM is ready
    init: () => {
        ViewController.elements = {
            latInput: document.getElementById('latitude'),
            lonInput: document.getElementById('longitude'),
            fetchButton: document.getElementById('fetch-button'),
            buttonText: document.getElementById('button-text'),
            loadingSpinner: document.getElementById('loading-spinner'),
            errorMessage: document.getElementById('error-message'),
            resultsCard: document.getElementById('results-card'),
            currentTime: document.getElementById('current-time'),
            locationName: document.getElementById('location-name'),
            tempClass: document.getElementById('temp-classification'),
            tempValue: document.getElementById('temp-value'),
            cloudClass: document.getElementById('cloud-classification'),
            cloudValue: document.getElementById('cloud-value'),
            windClass: document.getElementById('wind-classification'),
            windValue: document.getElementById('wind-value'),
            skyIcon: document.getElementById('sky-icon'),
            statusClock: document.getElementById('status-clock')
        };
    },

    // Display results
    renderResults: (data, displayTime, winds, location, timezone) => {
        const { elements } = ViewController;
        const tempF = data.temperature_2m;
        const cloudPct = data.cloud_cover;

        ViewController.timezone = timezone || 'UTC';

        const formattedTime = new Intl.DateTimeFormat(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
            timeZone: ViewController.timezone
        }).format(displayTime);

        elements.currentTime.textContent = formattedTime;
        if (elements.statusClock) {
            elements.statusClock.textContent = new Intl.DateTimeFormat(undefined, {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: ViewController.timezone
            }).format(displayTime);
        }
        elements.locationName.textContent = location; 

        elements.tempClass.textContent = ClassificationRules.classifyTemperature(tempF);
        elements.tempValue.textContent = Number.isFinite(tempF)
            ? `Value: ${tempF.toFixed(1)} °F`
            : 'Value: --';

        elements.cloudClass.textContent = ClassificationRules.classifyCloudCover(cloudPct);
        elements.cloudValue.textContent = Number.isFinite(cloudPct)
            ? `Value: ${cloudPct.toFixed(0)} %`
            : 'Value: --';

        elements.windClass.textContent = ClassificationRules.classifyWindProfile(winds);
        elements.windValue.textContent = winds && winds.length
            ? `Speeds: ${winds.map((speed) => `${speed.toFixed(1)} mph`).join(', ')}`
            : 'Speeds: --';
        
        elements.resultsCard.hidden = false;

        ViewController.updateCloudDensity(cloudPct);
        ViewController.updateSkyIcon(displayTime, ViewController.timezone);
    },

    // Loading state toggle
    toggleLoadingState: (isLoading) => {
        const { elements } = ViewController;
        // Check if the button element exists before trying to access its properties
        if (!elements.fetchButton) return; 

        if (isLoading) {
             elements.fetchButton.disabled = true;
        } else {
             ViewController.validateInputs(); 
        }
        
        elements.fetchButton.classList.toggle('loading', isLoading);
        elements.errorMessage.textContent = '';

        if (elements.buttonText) {
            elements.buttonText.style.display = isLoading ? 'none' : 'block';
        }

        if (elements.loadingSpinner) {
            elements.loadingSpinner.style.display = isLoading ? 'block' : 'none';
        }
    },

    // Error display
    showError: (message) => {
        ViewController.elements.errorMessage.textContent = `Error: ${message}`;
        ViewController.elements.resultsCard.hidden = true;
    },

    // Input validation 
    validateInputs: () => {
        const { elements } = ViewController;
        
        // Safety check: if button or inputs are missing, default to disabled and exit
        if (!elements.fetchButton || !elements.latInput || !elements.lonInput) {
            if (elements.fetchButton) elements.fetchButton.disabled = true;
            return false;
        }

        const lat = parseFloat(elements.latInput.value);
        const lon = parseFloat(elements.lonInput.value);

        const isValid = !isNaN(lat) && lat >= -90 && lat <= 90 &&
                        !isNaN(lon) && lon >= -180 && lon <= 180;

        elements.fetchButton.disabled = !isValid;
        return isValid;
    }
};

ViewController.updateSkyIcon = (date, timezone = 'UTC') => {
    const { skyIcon } = ViewController.elements;
    if (!skyIcon || !(date instanceof Date) || isNaN(date)) return;

    const formatter = new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        hour12: false,
        timeZone: timezone
    });

    const hour = parseInt(formatter.format(date), 10);
    const isDaytime = hour >= 6 && hour < 18;

    skyIcon.classList.remove('sun', 'moon');
    skyIcon.classList.add(isDaytime ? 'sun' : 'moon');
    skyIcon.setAttribute('aria-label', isDaytime ? 'Sun icon' : 'Moon icon');
};

ViewController.updateCloudDensity = (cloudPct) => {
    const body = document.body;
    if (!body || typeof cloudPct !== 'number' || isNaN(cloudPct)) return;

    body.classList.remove('clouds-clear', 'clouds-partly', 'clouds-overcast');

    let cloudClass = 'clouds-clear';

    if (cloudPct >= 70) {
        cloudClass = 'clouds-overcast';
    } else if (cloudPct >= 30) {
        cloudClass = 'clouds-partly';
    }

    body.classList.add(cloudClass);

    const baseOpacity = 0.12;
    const derivedOpacity = Math.min(baseOpacity + Math.min(cloudPct / 120, 0.7), 0.95);

    const derivedScale = 0.65 + cloudPct / 140;
    const derivedPrimarySpeed = Math.max(34 - cloudPct / 3, 12);
    const derivedSecondarySpeed = Math.max(38 - cloudPct / 3.5, 14);
    const derivedOffset = Math.min(-45 + cloudPct / 2, 10);

    const hueShift = -6 + (cloudPct / 100) * 16;
    const saturation = 108 - (cloudPct / 100) * 38; // percent
    const lightness = 90 - (cloudPct / 100) * 15;   // percent

    body.style.setProperty('--cloud-opacity', derivedOpacity.toFixed(3));
    body.style.setProperty('--cloud-scale', derivedScale.toFixed(3));
    body.style.setProperty('--cloud-speed-primary', `${derivedPrimarySpeed.toFixed(2)}s`);
    body.style.setProperty('--cloud-speed-secondary', `${derivedSecondarySpeed.toFixed(2)}s`);
    body.style.setProperty('--cloud-offset-y', `${derivedOffset.toFixed(1)}px`);
    body.style.setProperty('--sky-hue-shift', hueShift.toFixed(2));
    body.style.setProperty('--sky-saturation', `${Math.max(saturation, 50).toFixed(1)}%`);
    body.style.setProperty('--sky-lightness', `${Math.max(lightness, 70).toFixed(1)}%`);
};

// 3. TIME SERVICE
const TimeService = {
    fetchLocalTime: async (lat, lon, timeoutMs = 1500) => {
        const endpoint = `https://timeapi.io/api/Time/current/coordinate?latitude=${lat}&longitude=${lon}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        try {
            const response = await fetch(endpoint, {
                headers: {
                    'Accept': 'application/json'
                },
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error(`Time API status ${response.status}`);
            }

            const data = await response.json();

            if (!data?.dateTime) {
                throw new Error('Time API returned unexpected payload.');
            }

            return {
                dateTimeISO: data.dateTimeIso || data.dateTime || null,
                year: data.year,
                month: data.month,
                day: data.day,
                hour: data.hour,
                minute: data.minute,
                second: data.seconds ?? data.second ?? 0,
                millisecond: data.milliSeconds ?? data.millisecond ?? 0,
                timezone: data.timeZone || data.timezone || data.timezoneName || undefined
            };
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.warn('TimeService.fetchLocalTime failed, falling back to forecast time.', error);
            }
            return null;
        } finally {
            clearTimeout(timeoutId);
        }
    }
};

// 4. API SERVICES (CONTROLLER LOGIC)
const WeatherService = {
    fetchLocationName: async (lat, lon) => {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`;
        
        try {
            const response = await fetch(url);

            if (!response.ok) return `${lat}, ${lon} (Geocoding Service Failed)`;

            const data = await response.json();

            if (data.address) {
                const { city, town, village, suburb, state, country } = data.address;
                const locality = city || town || village || suburb;
                return [locality, state, country].filter(Boolean).join(', ') || `${lat}, ${lon}`;
            }

            if (data.display_name) {
                const parts = data.display_name.split(',').map(part => part.trim()).filter(Boolean);
                return parts.slice(0, 1).concat(parts.slice(-2)).join(', ');
            }
            
            return `${lat}, ${lon} (Location Not Identified)`;

        } catch (error) {
            return `${lat}, ${lon} (Geocoding Failed)`;
        }
    },

    fetchWeatherAndClassify: async () => {
        const { elements, toggleLoadingState, renderResults, validateInputs } = ViewController;
        // Check V() again, just in case
        if (!validateInputs()) return; 

        const lat = elements.latInput.value;
        const lon = elements.lonInput.value;

        const variables = 'temperature_2m,cloud_cover,wind_speed_10m,wind_speed_80m,wind_speed_120m,wind_speed_180m';
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=${variables}&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=1`;

        toggleLoadingState(true);
        elements.resultsCard.hidden = true;

        try {
            const weatherResponse = await fetch(weatherUrl);
            
            if (!weatherResponse.ok) throw new Error(`Weather API Status ${weatherResponse.status}`);
            
            const data = await weatherResponse.json();
            const hourly = data.hourly;
            if (!hourly || hourly.time.length === 0) throw new Error('No hourly data.');

            const [locationResult, timeResult] = await Promise.allSettled([
                WeatherService.fetchLocationName(lat, lon),
                TimeService.fetchLocalTime(lat, lon)
            ]);

            const locationName = locationResult.status === 'fulfilled'
                ? locationResult.value
                : `${lat}, ${lon}`;

            const localTimeInfo = timeResult.status === 'fulfilled'
                ? timeResult.value
                : null;

            const timezone = (localTimeInfo && localTimeInfo.timezone) || data.timezone || 'UTC';
            const offsetSeconds = typeof data.utc_offset_seconds === 'number' ? data.utc_offset_seconds : 0;
            const sign = offsetSeconds >= 0 ? '+' : '-';
            const absOffset = Math.abs(offsetSeconds);
            const offsetHours = String(Math.floor(absOffset / 3600)).padStart(2, '0');
            const offsetMinutes = String(Math.floor((absOffset % 3600) / 60)).padStart(2, '0');
            const offsetString = `${sign}${offsetHours}:${offsetMinutes}`;

            const forecastTimes = hourly.time.map((timestamp) => new Date(`${timestamp}:00${offsetString}`));

            const targetTime = (() => {
                if (localTimeInfo?.dateTimeISO) {
                    const iso = localTimeInfo.dateTimeISO;
                    const isoWithOffset = /[Zz]|[+-]\d{2}:?\d{2}$/.test(iso)
                        ? iso
                        : `${iso}${offsetString}`;
                    const parsed = new Date(isoWithOffset);
                    if (!Number.isNaN(parsed)) {
                        return parsed;
                    }
                }

                if (localTimeInfo) {
                    const {
                        year,
                        month,
                        day,
                        hour,
                        minute,
                        second,
                        millisecond
                    } = localTimeInfo;

                    const isoString = `${padNumber(year, 4)}-${padNumber(month, 2)}-${padNumber(day, 2)}T${padNumber(hour, 2)}:${padNumber(minute, 2)}:${padNumber(second, 2)}.${padNumber(millisecond, 3)}${offsetString}`;
                    return new Date(isoString);
                }

                const now = new Date();
                const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
                return new Date(utcMs + offsetSeconds * 1000);
            })();

            let closestIndex = 0;
            let smallestDiff = Number.POSITIVE_INFINITY;

            forecastTimes.forEach((forecastTime, idx) => {
                const diff = Math.abs(forecastTime.getTime() - targetTime.getTime());
                if (diff < smallestDiff) {
                    smallestDiff = diff;
                    closestIndex = idx;
                }
            });

            const temperature = hourly.temperature_2m?.[closestIndex];
            const cloudCover = hourly.cloud_cover?.[closestIndex];
            const windSamples = [
                hourly.wind_speed_10m?.[closestIndex],
                hourly.wind_speed_80m?.[closestIndex],
                hourly.wind_speed_120m?.[closestIndex],
                hourly.wind_speed_180m?.[closestIndex]
            ].filter((value) => typeof value === 'number' && !Number.isNaN(value));

            const currentData = {
                temperature_2m: Number.isFinite(temperature) ? temperature : NaN,
                cloud_cover: Number.isFinite(cloudCover) ? cloudCover : NaN
            };

            const displayTime = targetTime;

            renderResults(
                currentData,
                displayTime,
                windSamples.length ? windSamples : [],
                locationName,
                localTimeInfo?.timezone || timezone
            );
        } catch (err) {
            ViewController.showError(err.message || 'Could not retrieve data.');
        } finally {
            toggleLoadingState(false);
        }
    }
};


const updateStatusClock = () => {
    const { statusClock } = ViewController.elements;
    if (!statusClock) return;

    const now = new Date();
    statusClock.textContent = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: ViewController.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
    }).format(now);
};

const trySetUserCoordinates = () => {
    const { elements, validateInputs } = ViewController;
    if (!navigator?.geolocation || !elements.latInput || !elements.lonInput) {
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            if (Number.isFinite(latitude)) {
                elements.latInput.value = latitude.toFixed(4);
            }
            if (Number.isFinite(longitude)) {
                elements.lonInput.value = longitude.toFixed(4);
            }
            validateInputs();
        },
        (error) => {
            console.warn('Geolocation permission denied or unavailable:', error?.message || error);
        },
        {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 300000
        }
    );
};

// 4. INITIALIZER
const initialize = () => {
    ViewController.init();
    
    const { latInput, lonInput, fetchButton } = ViewController.elements;
    
    // Only proceed if critical elements exist
    if (fetchButton) {
        fetchButton.addEventListener('click', WeatherService.fetchWeatherAndClassify);
    }
    if (latInput) {
        latInput.addEventListener('input', ViewController.validateInputs);
    }
    if (lonInput) {
        lonInput.addEventListener('input', ViewController.validateInputs);
    }

    // if the default values (40.7128, -74.0060) are valid.
    ViewController.validateInputs(); 

    ViewController.updateSkyIcon(new Date(), ViewController.timezone);
    ViewController.updateCloudDensity(50);

    updateStatusClock();
    setInterval(updateStatusClock, 60000);

    trySetUserCoordinates();
};

// Try to initialize immediately if DOM is already ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
} else {
    // DOM is already ready
    initialize();
}