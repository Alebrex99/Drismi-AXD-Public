/*VERSION 2
 *
 * Make sure to install dependencies with
 * 
 * 		npm install
 *
 * Then run this file with
 *
 *		npm start
 *
 */

//----------------------SFRUTTARE UN SERVER EXPRESS EMBEDDED (POSSIBILITA ESCLUSA)--------------------------
//versione SERVER con express: https://socket.io/docs/v4/server-initialization/
/*const app = express();
const server = createServer(app);
const io = new Server(server); //Server instance (di base è httpServer di node.js)

const __dirname = dirname(fileURLToPath(import.meta.url));

//route per la home page (è anche la stessa per il browser se in index.html si usa solo io() senza url)
app.get('/', (req, res) => {
  res.sendFile(join(__dirname, 'index.html'));
  //res.send('<h1>Hello world</h1>');
});
-------------------------------------------------------------------------------------*/



//-------------------CLIENT SOCKET.IO - CONNESSIONE SERVER PROTOPIE ------------------
//server DRISMI es. su localhost:3000
//server ProtoPie Connect su localhost:9981
//bridge app come plugin che si connetta con socket.io sia a ProtoPie Connect che a server DRISMI (al posto di Home assistant)

//Client Bridge app che si connette a ProtoPie Connect e a server DRISMI
const io = require("socket.io-client");
const ws = require("ws");

let SD_URL; //sta per server DRISMI url


//------------- ProtoPie Connect configiration -------------

 // Modify this with the name of your Bridge App.
 // This is what will be displayed in ProtoPie connect
 // as the source of any messages sent from this app.
const PP_CONNECT_APP_NAME = "Drismi Bridge App";

// This should work fine if you have this app and ProtoPie
// Connect running on the same computer with the default settings.
// Only modify this if you have ProtoPie Connect running on a
// different server or port. 
const PP_CONNECT_SERVER_ADDRESS = "http://localhost:9981";


//------------------ ProtoPie Connect Stuff ------------------
// This establishes the connection to ProtoPie Connect via Socket.io
console.log( "[PP-CONNECT] Connecting to ProtoPie Connect on", PP_CONNECT_SERVER_ADDRESS );
const ppConnect = io(PP_CONNECT_SERVER_ADDRESS, {
  reconnectionAttempts: 5,
  timeout: 1000 * 10,
});

ppConnect
	.on( "connect", async () => {
		console.log( "[PP-CONNECT] Connected to ProtoPie Connect on", PP_CONNECT_SERVER_ADDRESS );
		ppConnect.emit("ppBridgeApp", { name: PP_CONNECT_APP_NAME });
		sendMessageToConnect( "BRIDGE_APP_READY", PP_CONNECT_APP_NAME);

// =========> Successful connection to ProtoPie Connect. Do other app initialization stuff here.

	})
	.on( "ppMessage", (message) => {
		console.log('[PP-CONNECT] Received a message from ProtoPie Connect', message);

// =========> Handle incoming messages from ProtoPie Connect here.

		switch (message.messageId) {
			case "SD_URL":
				//Inizio ricezione URL da Protopie del Server Drismi
				SD_URL = message.value;
				SD_makeConnection();
				break;
			case "SD_AUTH":
				//imposto il authentication token ricevuto da protopie per la Home Assistant instance
				SD_AUTH = message.value;
				break;
		}

	});

//Use this function to send messages to ProtoPie Connect (DA VI-GRADE A PROTOPIE CONNECT)
function sendMessageToConnect(messageId, value) {
    console.log(`[PP-CONNECT] Sending message '${messageId}: ${value}' to ProtoPie Connect`);
    ppConnect.emit("ppMessage", {
      messageId,
      value
    });
}


//------------- Server DRISMI Stuff -------------
let sdSocket;
global.WebSocket = ws; //per far funzionare la libreria home-assistant-js-websocket (utile anche per l'attuale), è sollevata a globale
async function SD_makeConnection(){
	//aggiungo direttamente qui il controllo URL + AUTH
	if(SD_URL == null){ //|| HA_AUTH == null || HA_ENTITY == null
		console.log("[SERVER DRISMI] Missing URL or AUTH token");
		return;
	}
	console.log("[SERVER DRISMI] Connecting to ", SD_URL);

	//connessione con server DRISMI tramite nuovo socket.io
	sdSocket = await io(SD_URL, {
		reconnectionAttempts: 5,
		timeout: 1000 * 10,
	});

	sdSocket.on( "connect", async (message) => {
		console.log( "[SERVER DRISMI] Connected to server DRISMI on", SD_URL );
		console.log( "[SERVER DRISMI] Message: ", message); //messaggio di benvenuto
		sendMessageToSD("start", "START"); //FORMATO SCELTO DA DRISMI
		//per poter iniziare a ricevere solo dopo lo START
	});
	//in ascolto su ogni messaggio di velocità //"carTelemetry_speed"
	sdSocket.on("carTelemetry_speed", (message) => {
		console.log("[SERVER DRISMI] carTelemetry_speed: ", message);
		sendMessageToConnect("carTelemetry_speed", message); //FORMATO SCELTO DA DRISMI
	});
	sdSocket.on("carTelemetry_gear", (message) => {
		console.log("[SERVER DRISMI] carTelemetry_gear: ", message);
		//Marce: PRND
		if(message> 0){ 
			message = 3;
		}
		else if (message == 0){ 
			message =2;
		}
		else if (message < 0){
			message = 1;
		}
		else{
			message = 0;
		}
		sendMessageToConnect("carTelemetry_gear", message);
	});
	sdSocket.on("carTelemetry_power", (message) =>{
		console.log("[SERVER DRISMI] carTelemetry_power: ", message);
		sendMessageToConnect("carTelemetry_power", message);
	});
	sdSocket.on("carTelemetry_rpm", (message) => {
		console.log("[SERVER DRISMI] carTelemetry_rpm: ", message);
		sendMessageToConnect("carTelemetry_rpm", message);
	});

	//LAT LNG ANGLE
	sdSocket.on("updateMapLng", (message) => {
		console.log("[SERVER DRISMI] updateMapLng: ", message);
		sendMessageToConnect("updateMapLng", message);
	});
	sdSocket.on("updateMapLat", (message) => {
		console.log("[SERVER DRISMI] updateMapLat: ", message);
		sendMessageToConnect("updateMapLat", message);
	});
	sdSocket.on("updateMapAngle", (message) => {
		console.log("[SERVER DRISMI] updateMapAngle: ", message);
		sendMessageToConnect("updateMapAngle", message);
	});

	//DISc FRAME
	sdSocket.on("updateDiscX", (message) => {
		console.log("[SERVER DRISMI] updateDiscX: ", message);
		sendMessageToConnect("updateDiscX", message);
	});

	sdSocket.on("updateDiscY", (message) => {
		console.log("[SERVER DRISMI] updateDiscY: ", message);
		sendMessageToConnect("updateDiscY", message);
	});

	sdSocket.on("updateDiscYAW", (message) => {
		console.log("[SERVER DRISMI] updateDiscYAW: ", message);
		sendMessageToConnect("updateDiscYAW", message);
	});	
}

//Invio messaggi da Protopie INTERFACCIA -> SERVER DRISMI
function sendMessageToSD(messageId, value) {
	console.log(`[SERVER DRISMI] Sending message '${messageId}:${value}' to server DRISMI`);
	sdSocket.emit(messageId, value);
}




//------------- ProtoPie Connect Socket.io connection error handling -------------

ppConnect
	.on( "connect_error", (err) => {
		console.error( "[PP-CONNECT] Connection error: ", err.toString() );
	})
	.on( "disconnect", (reason) => {
		console.log( "[PP-CONNECT] Disconnected from ProtoPie Connect: ", reason);
	});

ppConnect.io
	.on( "reconnect_attempt", (count) => {
		console.log( "[PP-CONNECT] Retry connection attempt ", count);
	})
	.on( "reconnect_failed", () => {
		console.error( `[PP-CONNECT] Connection to ProtoPie Connect failed. Is ProtoPie Connect running on ${PP_CONNECT_SERVER_ADDRESS} ?` );
	});

//------------- Handle exit -------------

function exit() {
  ppConnect.disconnect();
  process.exit();
}

process.on('SIGINT', function () {
  exit();
});

