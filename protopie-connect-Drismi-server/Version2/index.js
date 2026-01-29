/*VERSION 2: CLIENT BAD SITUATION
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

//server DRISMI es. su localhost:port 3000
//server ProtoPie Connect su localhost:port 9981
//bridge app come plugin che si connetta con socket.io sia a ProtoPie Connect che a server DRISMI (al posto di Home assistant)

//Client Bridge app che si connette a ProtoPie Connect e a server DRISMI
const io = require("socket.io-client");
const ha = require("home-assistant-js-websocket");
const ws = require("ws");

//let HA_URL; //sta per home assistant url
let SD_URL; //sta per server DRISMI url
//let HA_AUTH;
//let SD_AUTH;
//let HA_ENTITY;
//let SD_ENTITY;
let room;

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
				//console.log("SD_URL: ", SD_URL);
				//if(HA_AUTH !=null){ //arrivando l'URL controllo se è già arrivato l'auth token, quindi la connessione si farà se entrambi disponibili
				//HA_makeConnection();
				SD_makeConnection();
				//}
				break;
			case "SD_AUTH":
				//imposto il authentication token ricevuto da protopie per la Home Assistant instance
				SD_AUTH = message.value;
				//console.log("SD_AUTH: ", SD_AUTH);
				//if(HA_URL !=null){ 
				//HA_makeConnection();
				//}
				break;
		}

	});

//Use this function to send messages to ProtoPie Connect (DA VI-GRADE A PROTOPIE CONNECT)
function sendMessageToConnect(messageId, value) {

    console.log(`[PP-CONNECT] Sending message '${messageId}:${value}' to ProtoPie Connect`);

    ppConnect.emit("ppMessage", {
      messageId,
      value
    });
}




//------------- Server DRISMI Stuff -------------
let sdSocket;
async function SD_makeConnection(){
	//aggiungo direttamente qui il controllo URL + AUTH
	if(SD_URL == null){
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
	})
	//in ascolto su ogni messaggio di velocità //"carTelemetry_speed"
	sdSocket.on("carTelemetry_speed", (message) => {
		console.log("[SERVER DRISMI] carTelemetry_speed: ", message);
		//RICEVO DATI DAL SERVER DRISMI:
		//let velocity = 200; //valore di default
		sendMessageToConnect("carTelemetry_speed", message); //FORMATO SCELTO DA DRISMI
		//sendMessageToConnect("carTelemetry_speed", int(message)); //FORMATO SCELTO DA DRISMI
	}) 
	sdSocket.on("carTelemetry_gear", (message) => {
		console.log("[SERVER DRISMI] carTelemetry_gear: ", message);
		//PRND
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
	})
	sdSocket.on("carTelemetry_power", (message) =>{
		console.log("[SERVER DRISMI] carTelemetry_power: ", message);
		sendMessageToConnect("carTelemetry_power", message);
	});
	sdSocket.on("carTelemetry_rpm", (message) => {
		console.log("[SERVER DRISMI] carTelemetry_rpm: ", message);
		sendMessageToConnect("carTelemetry_rpm", message);
	})	
}

//INTERFACCIA -> SERVER DRISMI
function sendMessageToSD(messageId, value) {
	console.log(`[SERVER DRISMI] Sending message '${messageId}:${value}' to server DRISMI`);
	sdSocket.emit(messageId, value);
}






//------------------ Home Assistant Stuff (vedi API: ) ------------------
let haSocket;
global.WebSocket = ws; //per far funzionare la libreria home-assistant-js-websocket, è sollevata a globale
async function HA_makeConnection(){
	//aggiungo direttamente qui il controllo URL + AUTH
	if(HA_URL == null || HA_AUTH == null || HA_ENTITY == null){
		console.log("[HOME ASSISTANT] Missing URL or AUTH token");
		return;
	}
	console.log("[HOME ASSISTANT] Connecting to ", HA_URL);
	const haAuth = ha.createLongLivedTokenAuth(HA_URL, HA_AUTH).catch((err) =>
		console.log("[HOME ASSISTANT] Failed to create long-lived token. ",
		err)
	); //creazione token di lunga vita a partire da quello di ACCESS TOKEN
	//connessione asincrona con Home Assistant (serve perchè potrei continuare a ricevere da ProtoPie Connect), attendo e intanto faccio altro
	haSocket = await ha.createConnection({ auth: haAuth}).catch((err) => {
		console.log("[HOME ASSISTANT] Connection failed. ", err);
		exit();
	});
	console.log("[HOME ASSISTANT] Connected to ", HA_URL);
}

function setBrightness(brightness){
	//controllo se la connessione con Home Assistant è attiva prima di impostare la brightness
	if(haSocket == null){
		return;
	}
	//conversione brightness b in ingresso (0-100) in un valore tra 0 e 255
	brightness = Number(brightness) / 100 * 254;
	//se b è 0 o vicino a 0 in termini decimali, quindi minore di 1, la luce viene spenta
	if(brightness<1){
		ha.callService(haSocket, "light", "turn_off", {entity_id: HA_ENTITY}); //entity id della luce controllata da Home Assistant 
	} else {
		ha.callService(haSocket, "light", "turn_on", {entity_id: HA_ENTITY, brightness: brightness}); //se b è sopra 1 la luce viene accesa e settiamo la luminosità allo stesso tempo
	}
	//se b è sopra 1 la luce viene accesa e settiamo la luminosità allo stesso tempo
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

