import express from 'express';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Server } from 'socket.io';
import { todo } from 'node:test';

//versione SERVER con express: https://socket.io/docs/v4/server-initialization/
const app = express();
const server = createServer(app);
const io = new Server(server); //Server instance (di base è httpServer di node.js)

const __dirname = dirname(fileURLToPath(import.meta.url));

//route per la home page (è anche la stessa per il browser se in index.html si usa solo io() senza url)
app.get('/', (req, res) => {
  //res.sendFile(join(__dirname, 'index.html'));
  res.send('<h1>Hello world</h1>');
});

//EVENTI DEL SERVER E, CON SOCKET, DELL'ISTANZA I-ESIMA SOCKET
//potrei avere 1 server e N sockets connection
io.on('connection', (socket) => {
    console.log('a user connected');
    //questi eventi vengono invocati quando un client si connette o si disconnette
    socket.on('disconnect', () => {
      console.log('user disconnected');
    });

    socket.on('chat message', (msg) => {
        if(msg == 'START'){
            console.log('START command received');
            //streaming di dati dal server al client in modo continuo
            //TODO: invio dati ogni secondo al client, che li reinvia a ProtoPie Connect
            setInterval(() => {
                //emissione standard SERVER -> CLIENT
                socket.emit('carTelemetry_speed', { hello: 'world' });
            }, 1000);
        }

        /*//emissione BROADCAST dal Server, incluso il socket emittente
        io.emit('chat message', msg);

        //emissione BROADCAST dall'istanza socket a client (escluso l'emittentee)
        //socket.broadcast.emit('hi');

        //emissione standard SERVER -> CLIENT
        socket.emit('json message', { hello: 'world' });
        */
    });



    
});




server.listen(3000, () => {
  console.log('server running at http://localhost:3000');
});