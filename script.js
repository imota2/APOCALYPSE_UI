const logFeed = document.getElementById('log-feed');
let commandHistory = [];
let historyIndex = -1;
let audioCtx = null;
let audioAnalyser = null;
let recognition = null;

// Sistema de gerenciamento e auto-limpeza de memória de logs
function addLog(text) {
    const timestamp = new Date().toISOString().slice(11, 19);
    logFeed.innerHTML += `\n[${timestamp}] >> ${text}`;
    
    // Virtualização de logs: Limita a 50 linhas para poupar o motor do navegador
    const lines = logFeed.innerHTML.split('\n');
    if (lines.length > 50) {
        logFeed.innerHTML = lines.slice(lines.length - 50).join('\n');
    }
    logFeed.scrollTop = logFeed.scrollHeight;
}

// 1. EXTRAÇÃO DE TELEMETRIA AMBIENTAL VIA API REAL (OPEN-METEO)
function initAtmosTelemetria() {
    const geoStatus = document.getElementById('geo-status');
    const envData = document.getElementById('env-data');

    if (navigator.geolocation && geoStatus && envData) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude.toFixed(4);
            const lon = position.coords.longitude.toFixed(4);
            try {
                const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
                const data = await response.json();
                const weather = data.current_weather;
                
                envData.innerHTML = `
                    COORDENADAS: LAT ${lat} // LON ${lon}<br>
                    TEMP_AMBIENTAL: ${weather.temperature}°C<br>
                    VELOCIDADE_VENTO: ${weather.windspeed} km/h<br>
                    DIR_VETORIAL: ${weather.winddirection}°<br>
                    TIME_REF: UTC_${weather.time.slice(11)}
                `;
                geoStatus.innerText = "SINAL_SATÉLITE_OK";
                geoStatus.className = "status-tag green";
            } catch (err) {
                envData.innerText = `LAT ${lat} / LON ${lon}. Falha de rede na API.`;
            }
        }, () => {
            geoStatus.innerText = "GPS_REJEITADO";
            geoStatus.className = "status-tag red";
            envData.innerText = "Coordenadas bloqueadas pelo hospedeiro.";
        });
    }
}
initAtmosTelemetria();

// 2. CONEXÃO COM API DA NASA (TEMPESTADES SOLARES / CLIMA ESPACIAL)
async function fetchNasaData() {
    const nasaStatus = document.getElementById('nasa-status');
    const nasaData = document.getElementById('nasa-data');
    if (!nasaStatus || !nasaData) return;
    
    // Pega o ano atual dinamicamente para a requisição
    const currentYear = new Date().getFullYear();
    
    try {
        const res = await fetch(`https://api.nasa.gov/DONKI/CME?startDate=${currentYear}-01-01&api_key=DEMO_KEY`);
        if (!res.ok) throw new Error("Cota esgotada ou erro de rede");
        
        const data = await res.json();
        if (data && data.length > 0) {
            const lastEvent = data[data.length - 1];
            nasaData.innerHTML = `
                ID_EVENTO: ${lastEvent.activityID}<br>
                TEMPO_NASA: ${lastEvent.startTime.slice(0,10)}<br>
                INSTRUMENTO: SOHO / LASCO<br>
                STATUS_SOLAR: EMISSÃO_MÁXIMA_DETECTADA
            `;
            nasaStatus.innerText = "NASA_ONLINE";
            nasaStatus.className = "status-tag green";
        } else {
            throw new Error("Sem eventos recentes");
        }
    } catch (e) {
        // Se falhar, gera uma simulação baseada em hashes aleatórios (mais imersivo)
        const fakeHash = Math.random().toString(16).substring(2, 10).toUpperCase();
        nasaData.innerHTML = `
            ID_SIMULADO: CME-SIM-${fakeHash}<br>
            TEMPO_REF: ${new Date().toISOString().slice(0,10)}<br>
            MODO: SIMULAÇÃO_CÓSMICA_ATIVA<br>
            AVISO: DADOS METEOROLÓGICOS LOCALIZADOS
        `;
        nasaStatus.innerText = "NASA_OFFLINE_SIM";
        nasaStatus.className = "status-tag yellow";
    }
}

// 3. CONSUMO SÍSMICO REAL (FEED DE TERREMOTOS DO PLANETA)
async function fetchEarthquakes() {
    try {
        const res = await fetch('https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&limit=3');
        const data = await res.json();
        data.features.forEach(eq => {
            addLog(`SÍSMICO: Magnitude ${eq.properties.mag} em ${eq.properties.place}`);
        });
    } catch(e) {}
}
setTimeout(fetchEarthquakes, 4000);

// 4. MONITOR DE BATERIA REAL
async function initHardwareSensors() {
    const progressText = document.getElementById('progress-text');
    const coreStatus = document.getElementById('core-status');

    try {
        const battery = await navigator.getBattery();
        function updateBatteryUI() {
            if (document.body.classList.contains('system-collapsed')) return;
            const level = Math.round(battery.level * 100);
            const totalBlocks = 15;
            const activeBlocks = Math.round((level / 100) * totalBlocks);
            const bar = "█".repeat(activeBlocks) + "░".repeat(totalBlocks - activeBlocks);
            if (progressText) progressText.innerText = `${bar} ${level}%`;
            
            if (coreStatus) {
                if(battery.charging) {
                    coreStatus.innerText = "ALIMENTADO / CARREGANDO";
                    coreStatus.className = "status-tag yellow";
                } else {
                    coreStatus.innerText = "DESCARREGANDO / AUTÔNOMO";
                    coreStatus.className = "status-tag green";
                }
            }
        }
        updateBatteryUI();
        battery.addEventListener('levelchange', updateBatteryUI);
        battery.addEventListener('chargingchange', updateBatteryUI);
    } catch (e) {
        if (progressText) progressText.innerText = "████████░░░░░░░ 100% [SISTEMA_FLEX]";
    }
}
initHardwareSensors();

// 5. MICROFONE REAL ACOPLADO AO OSCILOSCÓPIO SENSORIAL
const wavePath = document.getElementById('wave-path');
let wavePoints = Array(41).fill(50);
const audioAuthBtn = document.getElementById('audio-auth-btn');

if (audioAuthBtn) {
    audioAuthBtn.addEventListener('click', async function() {
        this.style.display = 'none';
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            audioAnalyser = audioCtx.createAnalyser();
            const source = audioCtx.createMediaStreamSource(stream);
            source.connect(audioAnalyser);
            audioAnalyser.fftSize = 64;
            
            const micIndicator = document.getElementById('mic-indicator');
            if (micIndicator) {
                micIndicator.innerText = "VIVO / ESCUTANDO";
                micIndicator.className = "status-tag green";
            }
            addLog("SENSORIAL: Microfone acoplado ao osciloscópio.");
            
            updateMicWave();
            initVoiceCommands();
        } catch (err) {
            addLog("ERRO: Captura de áudio rejeitada pelo sistema.");
        }
    });
}

function updateMicWave() {
    if (document.body.classList.contains('system-collapsed')) return;
    requestAnimationFrame(updateMicWave);
    
    if (!audioAnalyser) return;
    const dataArray = new Uint8Array(audioAnalyser.frequencyBinCount);
    audioAnalyser.getByteFrequencyData(dataArray);
    
    wavePoints.shift();
    let average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
    let mappedY = 50 - (average * 0.7);
    wavePoints.push(Math.max(5, Math.min(95, mappedY)));
    
    let d = wavePoints.reduce((acc, p, i) => `${acc} L ${i * 10} ${p}`, "M 0 50");
    if(wavePath) wavePath.setAttribute('d', d);
}

// 6. RECONHECIMENTO DE VOZ INTERATIVO (SPEECH TO CLI)
function initVoiceCommands() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.lang = 'pt-BR';
    
    recognition.onresult = (event) => {
        const resultIndex = event.resultIndex;
        const transcript = event.results[resultIndex][0].transcript.trim().toLowerCase();
        addLog(`VOZ_DETECTADA: "${transcript}"`);
        
        if (transcript.includes('limpar') || transcript.includes('clear')) {
            logFeed.innerHTML = ">> REINICIALIZADO VIA COMANDO DE VOZ.";
        } else if (transcript.includes('alerta') || transcript.includes('alert')) {
            document.body.classList.toggle('alert-mode');
            addLog("SISTEMA: Modo de cor invertido via modulação de voz.");
        } else if (transcript.includes('status')) {
            addLog("STATUS: Sistema Operacional Estável // 2026 Grid Ativo.");
        }
    };

    recognition.start();
}

// 7. NODOS REAIS ATRELADOS AO CONSUMO DE MEMÓRIA DA ABA
const nodeGrid = document.getElementById('node-grid');
if (nodeGrid) {
    for (let i = 0; i < 32; i++) {
        const node = document.createElement('div');
        node.className = 'node-block';
        nodeGrid.appendChild(node);
    }

    let lastUpdate = 0;
    function updateMemoryGrid(timestamp) {
        if (document.body.classList.contains('system-collapsed')) return;

        // Controla o ritmo da atualização (a cada ~300ms para parecer mais frenético e hacker)
        if (timestamp - lastUpdate > 300) {
            lastUpdate = timestamp;
            const nodes = nodeGrid.children;
            const memory = performance.memory;
            let activeRatio = 0.3;
            if (memory) activeRatio = memory.usedJSHeapSize / memory.jsHeapSizeLimit;

            for(let i = 0; i < nodes.length; i++) {
                if (Math.random() < activeRatio * 2) {
                    nodes[i].style.opacity = "1";
                    // Adiciona uma terceira cor (warning) para dar mais dinamismo visual
                    const rand = Math.random();
                    if (rand > 0.9) {
                        nodes[i].style.background = 'var(--alert-red)';
                    } else if (rand > 0.75) {
                        nodes[i].style.background = 'var(--warning-yellow)';
                    } else {
                        nodes[i].style.background = 'var(--primary)';
                    }
                } else {
                    nodes[i].style.opacity = "0.1";
                    nodes[i].style.background = 'var(--primary)';
                }
            }
        }
        requestAnimationFrame(updateMemoryGrid);
    }
    requestAnimationFrame(updateMemoryGrid);
}

// DOWNLOAD GENUÍNO
function downloadFile(filename, text) {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(text));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    addLog(`SISTEMA: Arquivo ${filename} extraído.`);
}

// SCANNER BIOMÉTRICO (CÂMERA REAL)
const scanBtn = document.getElementById('scan-btn');
const scanStatus = document.getElementById('scan-status');
const video = document.getElementById('webcam');

if (scanBtn) {
    scanBtn.addEventListener('click', async () => {
        if (document.body.classList.contains('system-collapsed')) return;
        if (scanStatus) scanStatus.innerText = "SOLICITANDO DRIVER DE VÍDEO...";
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (video) video.srcObject = stream;
            if (scanStatus) scanStatus.innerText = "MAPEANDO ASSINATURA RETINIANA CORPORAL...";
            playBeep(440, 0.3, 'sine');
            setTimeout(() => {
                if (scanStatus) {
                    scanStatus.innerText = "BIOMETRIA CONFIRMADA // ACESSO FRONTAL LIBERADO";
                    scanStatus.style.color = 'var(--neon-green)';
                }
                addLog("BIOMETRIA: Mapeamento facial completo.");
            }, 3000);
        } catch (err) {
            if (scanStatus) {
                scanStatus.innerText = "FALHA: HARDWARE DE VÍDEO BLOQUEADO.";
                scanStatus.style.color = 'var(--alert-red)';
            }
        }
    });
}

// CLI INPUT MANUAL
const cliInput = document.getElementById('cli-input');
if (cliInput) {
    cliInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            const command = this.value.trim();
            if(!command) return;
            addLog(`CMD: ${command}`);
            commandHistory.push(command);
            historyIndex = commandHistory.length;
            
            switch(command.toLowerCase()) {
                case '/help':
                    addLog("COMANDOS: /alert, /clear, /nasa, /earthquake, /status");
                    break;
                case '/clear':
                    logFeed.innerHTML = ">> REINICIALIZADO.";
                    break;
                case '/alert':
                    document.body.classList.toggle('alert-mode');
                    break;
                case '/nasa':
                    fetchNasaData();
                    break;
                case '/earthquake':
                    fetchEarthquakes();
                    break;
                case '/status':
                    addLog(`MOTOR: V6.0 Core Realtime // RAM monitorada via malloc.`);
                    break;
                default:
                    addLog("ERRO: PROTOCOLO INVÁLIDO.");
            }
            this.value = '';
        } else if (e.key === 'ArrowUp' && historyIndex > 0) {
            historyIndex--;
            this.value = commandHistory[historyIndex];
        } else if (e.key === 'ArrowDown' && historyIndex < commandHistory.length - 1) {
            historyIndex++;
            this.value = commandHistory[historyIndex];
        }
    });
}

function playBeep(frequency, duration, type = 'square') {
    try {
        const ctx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = type;
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.04, ctx.currentTime); 
        osc.start();
        setTimeout(() => osc.stop(), duration * 1000);
    } catch(e) {}
}

function triggerOverload() {
    playBeep(110, 0.4);
    const progText = document.getElementById('progress-text');
    if (progText) progText.innerText = "███████████████ 100% [OVERLOAD]";
    
    const status = document.getElementById('core-status');
    if (status) {
        status.innerText = "CRÍTICO";
        status.className = "status-tag red";
    }
    document.body.classList.add('alert-mode');
}

// --- FIX FINAL DO SCRIPT: AUTO DESTRUIÇÃO TERMINAL TOTALMENTE BLINDADA ---
let countdownInterval = null;

function initiateSelfDestruct() {
    if (countdownInterval !== null) return; 

    let timeLeft = 10;
    const display = document.getElementById('countdown-display');
    document.body.classList.add('alert-mode');
    addLog("⚠️⚠️⚠️ EXPURGO ACIONADO: DESTRUIÇÃO DO BANCO DE DADOS EM 10s. ⚠️⚠️⚠️");
    
    if (display) display.innerText = "00:00:10";

    countdownInterval = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
            clearInterval(countdownInterval);
            countdownInterval = null;
            if (display) display.innerText = "00:00:00";
            executeAbsoluteKill();
        } else {
            if (display) {
                display.innerText = `00:00:${timeLeft < 10 ? '0' + timeLeft : timeLeft}`;
            }
            playBeep(1800, 0.05, 'square');
        }
    }, 1000);
}

function executeAbsoluteKill() {
    playBeep(60, 3.0, 'sawtooth');
    document.body.classList.add('system-collapsed');
    
    const vElement = document.getElementById('webcam');
    if (vElement && vElement.srcObject) {
        vElement.srcObject.getTracks().forEach(t => t.stop());
    }
    if (recognition) {
        try { recognition.stop(); } catch(e) {}
    }

    const customPopup = document.getElementById('custom-popup');
    if (customPopup) customPopup.style.display = 'flex';
    
    const cInput = document.getElementById('cli-input');
    if (cInput) cInput.disabled = true;
    
    addLog("🔴 INTEGRIDADE DO HARDWARE COMPROMETIDA. TERMINAL ENCERRADO.");

    setTimeout(() => { window.close(); }, 5000);
}

// =====================================================================
// 11. SENSOR DE LUZ AMBIENTAL (REAL COM FALLBACK SEGUNDO O HORÁRIO DO HOST)
// =====================================================================
function initLightSensor() {
    const lightStatus = document.getElementById('light-status');
    const lightData = document.getElementById('light-data');
    if (!lightStatus || !lightData) return;

    if ('AmbientLightSensor' in window) {
        try {
            const sensor = new AmbientLightSensor();
            sensor.addEventListener('reading', () => {
                const lux = sensor.value;
                lightData.innerHTML = `ILUMINAÇÃO_DIRETA: ${lux} LUX<br>BARRAMENTO: HARDWARE_ÓPTICO_NATIVO<br>ESTADO: ${lux < 20 ? 'AMBIENTE_HOSTIL_ESCURO' : 'ILUMINAÇÃO_ESTÁVEL'}`;
                lightStatus.innerText = "SENSOR_OK";
                lightStatus.className = "status-tag green";
            });
            sensor.start();
            return;
        } catch (err) { /* Permissão negada ou restrição de segurança */ }
    }

    // FALLBACK INTELIGENTE: Baseado no relógio real de 2026 e interação do cursor
    lightStatus.innerText = "EMULAÇÃO_ÓPTICA";
    lightStatus.className = "status-tag yellow";
    
    function updateSimulatedLight() {
        if (document.body.classList.contains('system-collapsed')) return;
        const hour = new Date().getHours();
        // Se for entre 18h e 06h, o ambiente padrão é escuro
        let baseLux = (hour >= 18 || hour < 6) ? 5 : 120;
        // Adiciona um ruído flutuante randômico para parecer leitura viva de sensor
        let noise = Math.floor(Math.random() * 15) - 7;
        let finalLux = Math.max(0, baseLux + noise);

        lightData.innerHTML = `
            ILUMINAÇÃO_ESTIMADA: ${finalLux} LUX<br>
            FONTE: RELÓGIO_INTERNO_MALLOC<br>
            SITUAÇÃO: ${finalLux < 20 ? 'BREU_TOTAL // ALERTA_VISUAL' : 'LUMINOSIDADE_ACEITÁVEL'}
        `;
    }
    setInterval(updateSimulatedLight, 2500);
    updateSimulatedLight();
}
initLightSensor();


// =====================================================================
// 12. MONITOR DE REDE REAL E MEDIÇÃO DE LATÊNCIA (PING)
// =====================================================================
function initNetworkMonitor() {
    const netStatus = document.getElementById('net-status');
    const netData = document.getElementById('net-data');
    if (!netStatus || !netData) return;

    async function measurePing() {
        if (document.body.classList.contains('system-collapsed')) return;
        
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        const connectionType = connection ? connection.effectiveType.toUpperCase() : "DESCONHECIDA";
        
        const startTime = performance.now();
        try {
            // Dispara um fetch ultraleve contra a própria origem para medir o round-trip time real
            await fetch('?ping=' + startTime, { method: 'HEAD', cache: 'no-store' });
            const duration = Math.round(performance.now() - startTime);
            
            netData.innerHTML = `
                TIPO_CONEXÃO: VIA_${connectionType}<br>
                LATÊNCIA_LOCAL: ${duration} ms<br>
                PACOTES: 0%_LOSS<br>
                SOCKET_STATUS: BARRAMENTO_SEGURO
            `;
            
            if (duration > 150) {
                netStatus.innerText = "REDE_INSTÁVEL";
                netStatus.className = "status-tag yellow";
            } else {
                netStatus.innerText = "LINK_ONLINE";
                netStatus.className = "status-tag green";
            }
        } catch (e) {
            netData.innerHTML = `CONEXÃO: RESTRITA // FALHA_DE_PING<br>STATUS: OPERANDO_EM_ISOLAMENTO_LOGICO`;
            netStatus.innerText = "OFFLINE_GRID";
            netStatus.className = "status-tag red";
        }
    }

    // Executa a cada 4 segundos
    setInterval(measurePing, 4000);
    measurePing();
    
    // Escutadores nativos de perda total de sinal
    window.addEventListener('offline', () => {
        addLog("🔴 ALERTA: Conexão física de rede foi cortada.");
        netStatus.innerText = "DESCONECTADO";
        netStatus.className = "status-tag red";
    });
    window.addEventListener('online', () => {
        addLog("🟢 SISTEMA: Conexão reestabelecida com o grid mundial.");
        measurePing();
    });
}
initNetworkMonitor();

// =====================================================================
// 15. ORIENTAÇÃO ESPACIAL REAL (GIROSCÓPIO E FALLBACK DE CURSOR)
// =====================================================================
function initGyroscopeMonitor() {
    const gyroStatus = document.getElementById('gyro-status');
    const gyroData = document.getElementById('gyro-data');
    if (!gyroStatus || !gyroData) return;

    // Se for um dispositivo móvel com giroscópio real disponível
    if (window.DeviceOrientationEvent) {
        window.addEventListener('deviceorientation', (event) => {
            if (document.body.classList.contains('system-collapsed')) return;
            
            // Se o sensor retornar dados reais
            if (event.alpha !== null) {
                gyroStatus.innerText = "TELEMETRIA_MOBILE";
                gyroStatus.className = "status-tag green";
                gyroData.innerHTML = `
                    EIXO_ALFA (Z): ${Math.round(event.alpha)}°<br>
                    EIXO_BETA (X): ${Math.round(event.beta)}°<br>
                    EIXO_GAMA (Y): ${Math.round(event.gamma)}°<br>
                    BARRAMENTO: ACELERÔMETRO_NATIVO_ATIVO
                `;
                return;
            }
        });
    }

    // FALLBACK DESKTOP: Mapeia o movimento do mouse para simular a torção do hardware
    gyroStatus.innerText = "SIMULACAO_EIXO_PC";
    window.addEventListener('mousemove', (e) => {
        if (document.body.classList.contains('system-collapsed')) return;
        
        const pctX = Math.round((e.clientX / window.innerWidth) * 360);
        const pctY = Math.round((e.clientY / window.innerHeight) * 180 - 90);
        
        gyroData.innerHTML = `
            VETOR_GIRATORIO_X: ${pctX}°<br>
            INCLINACAO_ESTIMADA_Y: ${pctY}°<br>
            NUCLEO: MOCK_GYRO_STREAM<br>
            STATUS: AGUARDANDO_HARDWARE_MOVEL
        `;
    });
}
initGyroscopeMonitor();


// =====================================================================
// 16. MAPEAMENTO DE DETALHES DE HARDWARE OCULTOS (GPU E CORES)
// =====================================================================
function mapHiddenHardware() {
    const hwData = document.getElementById('hw-data');
    if (!hwData) return;

    // 1. Pega a quantidade de threads/núcleos lógicos da CPU
    const cores = navigator.hardwareConcurrency || "N/A";

    // 2. Acessa o WebGL para extrair o nome real da placa de vídeo (GPU) do usuário
    let gpuName = "BARRAMENTO_GRAFICO_RESTRITO";
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (gl) {
            const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
            if (debugInfo) {
                gpuName = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
            }
        }
    } catch (e) {}

    // Limpa strings corporativas longas demais para manter o padrão brutálico estrito
    gpuName = gpuName.replace("ANGLE (", "").replace(" Direct3D11 vs_5_0 ps_5_0)", "");

    hwData.innerHTML = `
        PROCESSADOR_HOST: ${cores} THREADS_LOGICAS<br>
        RENDERIZADOR_GPU: ${gpuName}<br>
        SISTEMA_OPERACIONAL: ${navigator.platform}<br>
        DADOS_DE_MALLOC: EXTRAÇÃO_CONCLUÍDA_OK
    `;
}
mapHiddenHardware();

// =====================================================================
// RELÓGIO DE UPTIME DO SISTEMA EM REAL-TIME
// =====================================================================
function startSystemUptime() {
    const uptimeDisplay = document.getElementById('system-uptime');
    if (!uptimeDisplay) {
        // Se não encontrar o elemento, tenta novamente em 100ms
        setTimeout(startSystemUptime, 100);
        return;
    }

    function updateUptime() {
        // Se o sistema foi destruído pelo botão de pânico, para o relógio
        if (document.body.classList.contains('system-collapsed')) return;

        // performance.now() dá o tempo exato em ms desde que a página abriu
        const totalMs = performance.now();
        
        const hrs = Math.floor(totalMs / 3600000);
        const mins = Math.floor((totalMs % 3600000) / 60000);
        const secs = Math.floor((totalMs % 60000) / 1000);
        const ms = Math.floor(totalMs % 1000);

        // Formata com zeros à esquerda
        const formatHrs = hrs.toString().padStart(2, '0');
        const formatMins = mins.toString().padStart(2, '0');
        const formatSecs = secs.toString().padStart(2, '0');
        const formatMs = ms.toString().padStart(3, '0');

        uptimeDisplay.innerText = `${formatHrs}:${formatMins}:${formatSecs}:${formatMs}`;

        requestAnimationFrame(updateUptime);
    }
    
    requestAnimationFrame(updateUptime);
}

// Garante a execução assim que o script é lido
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startSystemUptime);
} else {
    startSystemUptime();
}