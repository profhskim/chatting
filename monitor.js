const os = require('os');
const fs = require('fs');
const path = require('path');
const https = require('https');

// ================= 기본 설정 =================
const CHECK_INTERVAL = 5000; // 모니터링 주기 (5초)
const MEMORY_THRESHOLD = 80; // 메모리 경고 임계치 (%)
const LOG_FILE = path.join(__dirname, 'server_monitor.log');
const DISCORD_WEBHOOK_URL = ''; // 디스코드/슬랙 웹훅 URL (필요시 입력)
// =============================================

/**
 * 외부 서비스로 알림 보내기 (Discord/Slack용)
 */
function sendNotification(message) {
    if (!DISCORD_WEBHOOK_URL) return;

    const data = JSON.stringify({ content: message });
    const url = new URL(DISCORD_WEBHOOK_URL);

    const options = {
        hostname: url.hostname,
        path: url.pathname + url.search,
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': data.length,
        },
    };

    const req = https.request(options);
    req.on('error', (error) => console.error('Webhook Error:', error));
    req.write(data);
    req.end();
}

/**
 * 시스템 자원 상태 계산
 */
function getSystemUsage() {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const memUsagePercent = ((usedMem / totalMem) * 100).toFixed(2);

    // os.loadavg()는 [1분, 5분, 15분] 평균 로드율 (Unix 계열 기준)
    const loadAvg = os.loadavg();
    const cpuLoad = loadAvg[0].toFixed(2);

    return {
        timestamp: new Date().toLocaleString(),
        memUsage: memUsagePercent,
        cpuLoad: cpuLoad,
        isCritical: parseFloat(memUsagePercent) > MEMORY_THRESHOLD,
    };
}

/**
 * 모니터링 실행 함수
 */
function monitor() {
    const stats = getSystemUsage();
    const logMessage = `[${stats.timestamp}] CPU Load: ${stats.cpuLoad}, Mem Usage: ${stats.memUsage}%`;

    // 1. 콘솔 출력
    console.log(logMessage);

    // 2. 임계치 초과 시 처리
    if (stats.isCritical) {
        const warningMessage = `⚠️ [ALERT] 리소스 과부하 감지!\n${logMessage}`;

        // 로그 파일에 추가
        fs.appendFileSync(LOG_FILE, warningMessage + '\n');

        // 알림 전송
        console.error(warningMessage);
        sendNotification(warningMessage);
    }
}

console.log('------------------------------------------');
console.log(' 서버 자원 모니터링을 시작합니다.');
console.log(` - 주기: ${CHECK_INTERVAL / 1000}초`);
console.log(` - 메모리 경고 기준: ${MEMORY_THRESHOLD}%`);
console.log(` - 로그 파일: ${LOG_FILE}`);
console.log('------------------------------------------');

// 모니터링 시작
setInterval(monitor, CHECK_INTERVAL);
