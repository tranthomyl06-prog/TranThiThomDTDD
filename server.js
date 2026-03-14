
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

let users = {}; 
let userSockets = {};

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join', (username) => {
    users[socket.id] = username;
    userSockets[username] = socket.id;
    io.emit('users', Object.values(users));
  });

  socket.on('chat', (msg) => {
    if (!users[socket.id]) return;
    if (msg && msg.to) {
      const toSocketId = userSockets[msg.to];
      if (toSocketId) {
        io.to(toSocketId).emit('chat', {
          name: users[socket.id],
          msg: msg.msg,
          private: true,
          to: msg.to
        });
        socket.emit('chat', {
          name: users[socket.id],
          msg: msg.msg,
          private: true,
          to: msg.to
        });
      }
    } else {
      io.emit('chat', {
        name: users[socket.id],
        msg: (msg && msg.msg) ? msg.msg : msg
      });
    }
  });
  socket.on('disconnect', () => {
    const username = users[socket.id];
    delete users[socket.id];
    if (username) delete userSockets[username];
    io.emit('users', Object.values(users));
  });
  socket.on('cancelPrivate', (data) => {
    const fromUser = users[socket.id];
    const toUser = data.to;
    const toSocketId = userSockets[toUser];
    if (toSocketId) {
      io.to(toSocketId).emit('cancelPrivate', { from: fromUser });
    }
  });
});

server.listen(4000, '0.0.0.0', () => {
  console.log('http://localhost:4000/');
});
