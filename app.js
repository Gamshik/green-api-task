/**
 * GREEN-API Client Web Application Logic
 * Senior Software Developer DevOps Task
 * 
 * Implements a clean, modular structure utilizing ES6+ features
 * to manage inputs, perform HTTP requests, and format output.
 */

class GreenApiClientApp {
    constructor() {
        this.initDOMElements();
        this.bindEvents();
        this.loadSavedTheme();
    }

    /**
     * Initializes DOM references with strict check
     */
    initDOMElements() {
        // Credentials
        this.apiUrlInput = document.getElementById('apiUrl');
        this.idInstanceInput = document.getElementById('idInstance');
        this.apiTokenInput = document.getElementById('apiTokenInstance');

        // Buttons
        this.btnGetSettings = document.getElementById('btn-getSettings');
        this.btnGetStateInstance = document.getElementById('btn-getStateInstance');
        this.btnSendMessage = document.getElementById('btn-sendMessage');
        this.btnSendFileByUrl = document.getElementById('btn-sendFileByUrl');
        this.btnCopy = document.getElementById('btn-copy');

        // Form Fields
        this.msgPhoneInput = document.getElementById('msg-phone');
        this.msgBodyInput = document.getElementById('msg-body');
        this.filePhoneInput = document.getElementById('file-phone');
        this.fileUrlInput = document.getElementById('file-url');

        // Output Panel
        this.responseOutput = document.getElementById('response-output');
        this.responseStatus = document.getElementById('response-status');

        // Theme toggle button
        this.themeToggleBtn = document.getElementById('theme-toggle');
        
        // Internal state
        this.lastRawResponse = null;
    }

    /**
     * Binds events to DOM elements
     */
    bindEvents() {
        // API Action triggers
        this.btnGetSettings.addEventListener('click', () => this.handleGetSettings());
        this.btnGetStateInstance.addEventListener('click', () => this.handleGetStateInstance());
        this.btnSendMessage.addEventListener('click', () => this.handleSendMessage());
        this.btnSendFileByUrl.addEventListener('click', () => this.handleSendFileByUrl());

        // Utilities
        this.btnCopy.addEventListener('click', () => this.copyOutputToClipboard());
        this.themeToggleBtn.addEventListener('click', () => this.toggleTheme());

        // Live phone preview events
        this.msgPhoneInput.addEventListener('input', () => this.updatePhonePreview(this.msgPhoneInput, 'msg-phone-preview'));
        this.filePhoneInput.addEventListener('input', () => this.updatePhonePreview(this.filePhoneInput, 'file-phone-preview'));

        // Input visual validation triggers
        const requiredInputs = [this.idInstanceInput, this.apiTokenInput];
        requiredInputs.forEach(input => {
            input.addEventListener('input', () => {
                if (input.value.trim() !== '') {
                    input.classList.remove('input-error');
                }
            });
        });
    }

    /**
     * Validates if core credentials are provided
     * @returns {boolean}
     */
    validateCredentials() {
        let isValid = true;

        if (!this.idInstanceInput.value.trim()) {
            this.idInstanceInput.classList.add('input-error');
            isValid = false;
        } else {
            this.idInstanceInput.classList.remove('input-error');
        }

        if (!this.apiTokenInput.value.trim()) {
            this.apiTokenInput.classList.add('input-error');
            isValid = false;
        } else {
            this.apiTokenInput.classList.remove('input-error');
        }

        if (!isValid) {
            this.renderError({
                error: "Missing Credentials",
                message: "Пожалуйста, заполните обязательные поля idInstance и apiTokenInstance"
            });
            this.animateWarningShake();
        }

        return isValid;
    }

    /**
     * Shakes the credential card on validation failure
     */
    animateWarningShake() {
        const card = document.querySelector('.credentials-card');
        card.style.animation = 'none';
        // Trigger reflow
        void card.offsetWidth; 
        card.style.animation = 'shake 0.4s ease-in-out';
    }

    /**
     * Extracts and cleans the target phone number, appending WhatsApp domain if necessary
     * @param {string} phoneRaw 
     * @returns {string} formatted chatId
     */
    formatChatId(phoneRaw) {
        const cleaned = phoneRaw.replace(/\D/g, '');
        if (!cleaned) return '';
        return cleaned.includes('@') ? cleaned : `${cleaned}@c.us`;
    }

    /**
     * Extracts filename from URL, falling back to a default format
     * @param {string} urlStr 
     * @returns {string} filename
     */
    getFileNameFromUrl(urlStr) {
        try {
            const url = new URL(urlStr);
            const pathname = url.pathname;
            const lastSegment = pathname.substring(pathname.lastIndexOf('/') + 1);
            if (lastSegment && lastSegment.includes('.')) {
                return decodeURIComponent(lastSegment);
            }
        } catch (e) {
            // URL parse failure
        }
        return 'file.bin'; // Default fallback
    }

    /**
     * Sets button state to loading/disabled
     * @param {HTMLElement} btn 
     * @param {boolean} isLoading 
     */
    setLoadingState(btn, isLoading) {
        if (isLoading) {
            btn.classList.add('loading');
            btn.disabled = true;
        } else {
            btn.classList.remove('loading');
            btn.disabled = false;
        }
    }

    /**
     * Executes standard fetch request with error handling
     * @param {string} method HTTP Method
     * @param {string} endpoint API Path segment
     * @param {object|null} payload Body payload
     * @param {HTMLElement} triggerButton The button clicked
     */
    async makeRequest(method, endpoint, payload = null, triggerButton = null) {
        if (!this.validateCredentials()) return;

        if (triggerButton) {
            this.setLoadingState(triggerButton, true);
        }

        const host = this.apiUrlInput.value.trim() || 'https://api.green-api.com';
        const idInstance = this.idInstanceInput.value.trim();
        const apiToken = this.apiTokenInput.value.trim();
        const url = `${host}/waInstance${idInstance}/${endpoint}/${apiToken}`;

        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        if (payload && method !== 'GET') {
            options.body = JSON.stringify(payload);
        }

        try {
            const response = await fetch(url, options);
            const statusText = `${response.status} ${response.statusText}`;

            let data;
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                data = { responseText: await response.text() };
            }

            if (response.ok) {
                this.renderResponse(data, statusText, 'success');
            } else {
                this.renderResponse(data, statusText, 'error');
            }
        } catch (error) {
            console.error('GREEN-API Request Error:', error);
            this.renderError({
                error: 'Network / CORS Error',
                message: 'Не удалось отправить запрос. Проверьте подключение к сети, правильность URL инстанса или наличие CORS-ограничений в вашем браузере.',
                details: error.message
            });
        } finally {
            if (triggerButton) {
                this.setLoadingState(triggerButton, false);
            }
        }
    }

    /* ==========================================================================
       API Action Handlers
       ========================================================================== */

    async handleGetSettings() {
        await this.makeRequest('GET', 'getSettings', null, this.btnGetSettings);
    }

    async handleGetStateInstance() {
        await this.makeRequest('GET', 'getStateInstance', null, this.btnGetStateInstance);
    }

    async handleSendMessage() {
        const phone = this.msgPhoneInput.value.trim();
        const message = this.msgBodyInput.value.trim();

        if (!phone) {
            this.msgPhoneInput.classList.add('input-error');
            this.renderError({ error: "Validation Error", message: "Пожалуйста, введите номер телефона получателя" });
            return;
        }
        this.msgPhoneInput.classList.remove('input-error');

        if (!message) {
            this.msgBodyInput.classList.add('input-error');
            this.renderError({ error: "Validation Error", message: "Пожалуйста, введите текст сообщения" });
            return;
        }
        this.msgBodyInput.classList.remove('input-error');

        const chatId = this.formatChatId(phone);
        const payload = {
            chatId: chatId,
            message: message
        };

        await this.makeRequest('POST', 'sendMessage', payload, this.btnSendMessage);
    }

    async handleSendFileByUrl() {
        const phone = this.filePhoneInput.value.trim();
        const fileUrl = this.fileUrlInput.value.trim();

        if (!phone) {
            this.filePhoneInput.classList.add('input-error');
            this.renderError({ error: "Validation Error", message: "Пожалуйста, введите номер телефона получателя" });
            return;
        }
        this.filePhoneInput.classList.remove('input-error');

        if (!fileUrl) {
            this.fileUrlInput.classList.add('input-error');
            this.renderError({ error: "Validation Error", message: "Пожалуйста, укажите URL-ссылку на файл" });
            return;
        }
        this.fileUrlInput.classList.remove('input-error');

        const chatId = this.formatChatId(phone);
        const fileName = this.getFileNameFromUrl(fileUrl);
        const payload = {
            chatId: chatId,
            urlFile: fileUrl,
            fileName: fileName
        };

        await this.makeRequest('POST', 'sendFileByUrl', payload, this.btnSendFileByUrl);
    }

    /* ==========================================================================
       Console Rendering & Formatting Utilities
       ========================================================================== */

    /**
     * Renders success/error response inside console code block
     * @param {object} data JSON object payload
     * @param {string} statusText Text showing HTTP code
     * @param {string} type 'success' | 'error'
     */
    renderResponse(data, statusText, type) {
        this.lastRawResponse = JSON.stringify(data, null, 2);
        
        // Highlight JSON syntax for professional coding aesthetic
        this.responseOutput.innerHTML = this.syntaxHighlight(data);
        this.responseOutput.classList.remove('empty-state');

        // Update status pill
        this.responseStatus.textContent = `Статус: ${statusText}`;
        this.responseStatus.className = `status-indicator ${type}`;
        this.btnCopy.disabled = false;
    }

    /**
     * Render direct frontend validation or network error
     * @param {object} errObj error details
     */
    renderError(errObj) {
        this.lastRawResponse = JSON.stringify(errObj, null, 2);
        this.responseOutput.innerHTML = this.syntaxHighlight(errObj);
        this.responseOutput.classList.remove('empty-state');
        
        this.responseStatus.textContent = `Ошибка клиента`;
        this.responseStatus.className = `status-indicator error`;
        this.btnCopy.disabled = false;
    }

    /**
     * Pretty formatter for JSON output with color highlighting tags
     * @param {object} json 
     * @returns {string} HTML string
     */
    syntaxHighlight(json) {
        if (typeof json !== 'string') {
            json = JSON.stringify(json, undefined, 2);
        }
        
        // Basic escaping to avoid script injection in console
        json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        
        return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g, function (match) {
            let cls = 'json-number';
            if (/^"/.test(match)) {
                if (/:$/.test(match)) {
                    cls = 'json-key';
                } else {
                    cls = 'json-string';
                }
            } else if (/true|false/.test(match)) {
                cls = 'json-boolean';
            } else if (/null/.test(match)) {
                cls = 'json-null';
            }
            return `<span class="${cls}">${match}</span>`;
        });
    }

    /**
     * Copy raw response text to Clipboard
     */
    async copyOutputToClipboard() {
        if (!this.lastRawResponse) return;
        
        try {
            await navigator.clipboard.writeText(this.lastRawResponse);
            
            // Temporary checkmark success state
            const originalSVG = this.btnCopy.innerHTML;
            this.btnCopy.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="#10b981">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                </svg>
            `;
            setTimeout(() => {
                this.btnCopy.innerHTML = originalSVG;
            }, 2000);
        } catch (err) {
            console.error('Could not copy text to clipboard', err);
        }
    }

    /* ==========================================================================
       Theme and Preview Utilities
       ========================================================================== */

    /**
     * Loads the saved theme from localStorage, default is dark
     */
    loadSavedTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        if (savedTheme === 'light') {
            document.body.classList.add('light-theme');
        } else {
            document.body.classList.remove('light-theme');
        }
    }

    /**
     * Toggles theme and saves to localStorage
     */
    toggleTheme() {
        const isLight = document.body.classList.toggle('light-theme');
        localStorage.setItem('theme', isLight ? 'light' : 'dark');
    }

    /**
     * Renders real-time formatted chatId representation for the user
     * @param {HTMLInputElement} inputEl 
     * @param {string} previewId 
     */
    updatePhonePreview(inputEl, previewId) {
        const previewEl = document.getElementById(previewId);
        const value = inputEl.value.trim();
        if (!value) {
            previewEl.textContent = '';
            return;
        }
        const formatted = this.formatChatId(value);
        previewEl.textContent = `Formatted format: ${formatted}`;
    }
}

// Instantiate Client Application on DOM Load
document.addEventListener('DOMContentLoaded', () => {
    window.greenClientApp = new GreenApiClientApp();
});
