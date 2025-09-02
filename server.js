const express = require('express');
const cors = require('cors');
const path = require('path');
const axios = require('axios');

const app = express();
const PORT = 3000;

// IP Address ของ ESP32 (เปลี่ยนตามที่ได้จาก Serial Monitor)
const ESP32_IP = "192.168.1.128";

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// แสดงสถานะเซิร์ฟเวอร์
console.log('🚀 Starting LED Control Server...');
console.log(`📡 ESP32 IP: ${ESP32_IP}`);

// Route สำหรับหน้าเว็บหลัก
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API: ดูสถานะ LED ทั้งหมดจาก ESP32
app.get('/api/status', async (req, res) => {
    try {
        console.log('📡 Getting LED status from ESP32...');
        const response = await axios.get(`http://${ESP32_IP}/status`, {
            timeout: 5000
        });
        
        console.log('✅ Status received from ESP32:', response.data);
        res.json({
            success: true,
            esp32_ip: ESP32_IP,
            data: response.data
        });
        
    } catch (error) {
        console.error('❌ Error getting status from ESP32:', error.message);
        res.status(500).json({
            success: false,
            error: 'Cannot connect to ESP32',
            esp32_ip: ESP32_IP,
            details: error.message
        });
    }
});

// API: ควบคุม LED แต่ละดวง
app.post('/api/led/:id', async (req, res) => {
    const ledId = req.params.id;
    const { command } = req.body;
    
    // ตรวจสอบข้อมูลที่ส่งมา
    if (!command || !['on', 'off', 'toggle'].includes(command.toLowerCase())) {
        return res.status(400).json({
            success: false,
            error: 'Invalid command. Use: on, off, or toggle'
        });
    }
    
    if (!['1', '2', '3'].includes(ledId)) {
        return res.status(400).json({
            success: false,
            error: 'Invalid LED ID. Use: 1, 2, or 3'
        });
    }
    
    try {
        console.log(`🔄 Sending command to ESP32 - LED ${ledId}: ${command}`);
        
        const response = await axios.post(`http://${ESP32_IP}/led/${ledId}`, {
            command: command.toLowerCase()
        }, {
            timeout: 5000,
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log(`✅ ESP32 Response:`, response.data);
        
        res.json({
            success: true,
            led_id: ledId,
            command: command,
            esp32_response: response.data
        });
        
    } catch (error) {
        console.error(`❌ Error controlling LED ${ledId}:`, error.message);
        res.status(500).json({
            success: false,
            error: 'Cannot connect to ESP32',
            led_id: ledId,
            command: command,
            details: error.message
        });
    }
});

// API: ควบคุม LED ทั้งหมด
app.post('/api/led/all', async (req, res) => {
    const { command } = req.body;
    
    if (!command || !['on', 'off', 'blink'].includes(command.toLowerCase())) {
        return res.status(400).json({
            success: false,
            error: 'Invalid command. Use: on, off, or blink'
        });
    }
    
    try {
        console.log(`🔄 Sending command to ESP32 - ALL LEDs: ${command}`);
        
        const response = await axios.post(`http://${ESP32_IP}/led/all`, {
            command: command.toLowerCase()
        }, {
            timeout: 5000,
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log(`✅ ESP32 Response:`, response.data);
        
        res.json({
            success: true,
            command: command,
            esp32_response: response.data
        });
        
    } catch (error) {
        console.error(`❌ Error controlling ALL LEDs:`, error.message);
        res.status(500).json({
            success: false,
            error: 'Cannot connect to ESP32',
            command: command,
            details: error.message
        });
    }
});

// API: ทดสอบการเชื่อมต่อ ESP32
app.get('/api/test', async (req, res) => {
    try {
        console.log('🧪 Testing ESP32 connection...');
        const startTime = Date.now();
        
        const response = await axios.get(`http://${ESP32_IP}/status`, {
            timeout: 3000
        });
        
        const responseTime = Date.now() - startTime;
        
        console.log(`✅ ESP32 connection test successful (${responseTime}ms)`);
        
        res.json({
            success: true,
            esp32_ip: ESP32_IP,
            response_time: responseTime,
            message: 'ESP32 connection is working!',
            esp32_data: response.data
        });
        
    } catch (error) {
        console.error('❌ ESP32 connection test failed:', error.message);
        res.status(500).json({
            success: false,
            esp32_ip: ESP32_IP,
            error: 'Cannot reach ESP32',
            details: error.message,
            suggestions: [
                'Check if ESP32 is powered on',
                'Verify ESP32 is connected to WiFi',
                'Check if IP address is correct',
                'Make sure both devices are on same network'
            ]
        });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('💥 Server Error:', err);
    res.status(500).json({
        success: false,
        error: 'Internal server error',
        details: err.message
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        available_endpoints: [
            'GET /api/status',
            'POST /api/led/1',
            'POST /api/led/2', 
            'POST /api/led/3',
            'POST /api/led/all',
            'GET /api/test'
        ]
    });
});

// เริ่มเซิร์ฟเวอร์
app.listen(PORT, () => {
    console.log('🌐 ================================');
    console.log(`🚀 LED Control Server is running!`);
    console.log(`📱 Website: http://localhost:${PORT}`);
    console.log(`🔧 API Base: http://localhost:${PORT}/api`);
    console.log(`📡 ESP32 IP: ${ESP32_IP}`);
    console.log('🌐 ================================');
    console.log('💡 Ready to control LEDs!');
    
    // ทดสอบการเชื่อมต่อ ESP32 เมื่อเริ่มเซิร์ฟเวอร์
    testESP32Connection();
});

// ฟังก์ชันทดสอบการเชื่อมต่อ ESP32
async function testESP32Connection() {
    console.log('\n🧪 Testing ESP32 connection...');
    
    try {
        const response = await axios.get(`http://${ESP32_IP}/status`, {
            timeout: 5000
        });
        
        console.log('✅ ESP32 connection successful!');
        console.log('📊 LED Status:', response.data);
        
    } catch (error) {
        console.log('❌ Cannot connect to ESP32');
        console.log('🔍 Troubleshooting:');
        console.log('   1. Check ESP32 is powered on');
        console.log('   2. Verify ESP32 WiFi connection');
        console.log(`   3. Confirm IP address: ${ESP32_IP}`);
        console.log('   4. Check both devices on same network');
    }
}

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down LED Control Server...');
    process.exit(0);
});