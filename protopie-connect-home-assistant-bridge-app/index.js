/*
 * ProtoPie Connect Bridge App Boilerplate code for Node.js
 * Author: Jeff Clarke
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

const io = require("socket.io-client");
const ha = require("home-assistant-js-websocket");
const ws = require("ws");

let HA_URL; //sta per home assistant url
let HA_AUTH;
let HA_ENTITY;
let room;

//------------- ProtoPie Connect configiration -------------

 // Modify this with the name of your Bridge App.
 // This is what will be displayed in ProtoPie connect
 // as the source of any messages sent from this app.
const PP_CONNECT_APP_NAME = "App name";

// This should work fine if you have this app and ProtoPie
// Connect running on the same computer with the default settings.
// Only modify this if you have ProtoPie Connect running on a
// different server or port. 
const PP_CONNECT_SERVER_ADDRESS = "http://localhost:9981";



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
			case "HA_URL":
				//Inizio ricezione URL da Protopie della Home Assistant instance
				HA_URL = message.value;
				console.log("HA_URL: ", HA_URL);
				//if(HA_AUTH !=null){ //arrivando l'URL controllo se è già arrivato l'auth token, quindi la connessione si farà se entrambi disponibili
				HA_makeConnection();
				//}
				break;
			case "HA_AUTH":
				//imposto il authentication token ricevuto da protopie per la Home Assistant instance
				HA_AUTH = message.value;
				console.log("HA_AUTH: ", HA_AUTH);
				//if(HA_URL !=null){ 
				HA_makeConnection();
				//}
				break;
			case "HA_ENTITY":
				HA_ENTITY = message.value;
				console.log("HA_ENTITY: ", HA_ENTITY);
				HA_makeConnection();
				break;
			case "ROOM":
				room = message.value;
				console.log("room: ", room);
				break;
			case "BRIGHTNESS":
				if (room == "Living Room"){ //considero per ora solo Living room dove ho il sensore controllato da Home Assistant
					setBrightness(message.value);
				}
				break;
		}

	});

// Use this function to send messages to ProtoPie Connect
function sendMessageToConnect(messageId, value) {

    console.log(`[PP-CONNECT] Sending message '${messageId}:${value}' to ProtoPie Connect`);

    ppConnect.emit("ppMessage", {
      messageId,
      value
    });
}

//------------------ Home Assistant Stuff (vedi API: ) ------------------
let haSocket;
global.WebSocket = ws; //per far funzionare la libreria home-assistant-js-websocket, è sollevata a globale
async function HA_makeConnection(){
	//aggiungo direttamente qui il controllo URL + AUTH
	console.log("[DEBUG] HA_URL updated to:", HA_URL);
	console.log("[DEBUG] HA_AUTH updated to:", HA_AUTH);
	console.log("[DEBUG] HA_ENTITY updated to:", HA_ENTITY);
	if(HA_URL == null || HA_AUTH == null || HA_ENTITY == null){
		console.log("[HOME ASSISTANT] Missing URL or AUTH token");
		return;
	}
	console.log("[HOME ASSISTANT] Connecting to ", HA_URL);
	const haAuth = ha.createLongLivedTokenAuth(HA_URL, HA_AUTH); //creazione token di lunga vita a partire da quello di ACCESS TOKEN
	console.log("[DEBUG] haAuth:", haAuth);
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

