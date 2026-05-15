const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// JSON 요청 바디를 파싱하기 위한 미들웨어
app.use(express.json());

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/index.html');
});

/**
 * 특정 방에 시스템 메시지나 공지를 보내는 HTTP 라우터
 * POST /send-to-room
 * Body: { "room": "방이름", "msg": "보낼 메시지" }
 */
app.post('/send-to-room', (req, res) => {
  const { room, msg } = req.body;

  if (!room || !msg) {
    return res.status(400).json({ error: 'room과 msg가 필요합니다.' });
  }

  // 특정 방에 있는 모든 유저에게 메시지 전송
  io.to(room).emit('chat message', `[공지] ${msg}`);
  
  console.log(`HTTP 요청을 통해 ${room} 방에 메시지 전송: ${msg}`);
  res.json({ success: true, message: `${room} 방에 메시지를 보냈습니다.` });
});

io.on('connection', (socket) => {
  // 실시간 접속자 수 업데이트 함수
  const updateUserCount = () => {
    io.emit('user count', io.engine.clientsCount);
  };

  console.log('사용자가 연결되었습니다:', socket.id);
  updateUserCount(); // 연결 시 카운트 전송

  // 특정 룸 접속
  socket.on('join room', (roomName) => {
    socket.join(roomName);
    console.log(`${socket.id}님이 ${roomName} 방에 입장했습니다.`);
    
    // 방에 있는 다른 사람들에게 알림
    socket.to(roomName).emit('chat message', `${socket.id.substring(0, 5)}님이 ${roomName} 방에 입장했습니다.`);
  });

  socket.on('disconnect', () => {
    console.log('사용자 연결이 끊겼습니다:', socket.id);
    updateUserCount(); // 연결 해제 시 카운트 전송
  });

  // 특정 룸에만 메시지 전송
  socket.on('chat message', (data) => {
    console.log('메시지 수신:', data);
    if (data.room) {
      // 해당 룸에 있는 모든 클라이언트(나 포함)에게 전송
      io.to(data.room).emit('chat message', data.msg);
    } else {
      // 룸이 지정되지 않은 경우 전체 전송
      io.emit('chat message', data.msg);
    }
  });

  // 타이핑 상태 브로드캐스트 (룸 지원 추가)
  socket.on('typing', (data) => {
    if (data.room) {
      socket.to(data.room).emit('typing', {
        userId: socket.id.substring(0, 5),
        isTyping: data.isTyping
      });
    } else {
      socket.broadcast.emit('typing', {
        userId: socket.id.substring(0, 5),
        isTyping: data.isTyping
      });
    }
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
});
