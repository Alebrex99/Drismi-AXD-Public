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
const moment = require('moment');
const axios = require('axios'); //semplifica le richieste alle API (come open weather API sito web)

//------------- ProtoPie Connect configiration -------------

 // Modify this with the name of your Bridge App.
 // This is what will be displayed in ProtoPie connect
 // as the source of any messages sent from this app.
const PP_CONNECT_APP_NAME = "Date/Time/Weather Bridge App";

// This should work fine if you have this app and ProtoPie
// Connect running on the same computer with the default settings.
// Only modify this if you have ProtoPie Connect running on a
// different server or port. 
const PP_CONNECT_SERVER_ADDRESS = "http://localhost:9981";

//OPEN WEATHER API
const LAT = 45.464203;
const LON = 9.189982;
const API_KEY = "your_open_weather_api_key_here"; //replace with your Open Weather API key
const OPEN_WEATHER_API =  `https://api.openweathermap.org/data/2.5/weather?lat=${LAT}&lon=${LON}&appid=${API_KEY}&units=metric`;




// This establishes the connection to ProtoPie Connect via Socket.io
console.log( "[PP-CONNECT] Connecting to ProtoPie Connect on", PP_CONNECT_SERVER_ADDRESS );
/*creation MANAGER for the URL: riusa lo stesso manager per chiamate successive ad io, 
se multiplex non è false; in pratica ogni volta che fai io() usi la stessa connessione TCP*/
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

	}) //è necessario inviare e ricevere su eventi registrati, questo è un evento che prototpie connect si aspetta
	.on( "ppMessage", (message) => {
		console.log('[PP-CONNECT] Received a message from ProtoPie Connect', message);

// =========> Handle incoming messages from ProtoPie Connect here. send back messages to ProtoPie Connect
		switch (message.messageId) {
			case "GET_TIME":
				sendMessageToConnect("TIME", moment().format('h:mm A'));
				console.log(message.value);
				break;
			case "GET_DATE":
				sendMessageToConnect("DATE", moment().format('dddd, MMMM D'));
				console.log(message.value);
				break;
			case "GET_WEATHER":
				//send request to API using axios
				axios.get(OPEN_WEATHER_API)
				.then((response) => {
					sendMessageToConnect("CURRENT_TEMP", response.data.main.temp);
					sendMessageToConnect("FEELS_LIKE_TEMP", response.data.main-feels_like);
					sendMessageToConnect("HUMIDITY", response.data.main.humidity);
					sendMessageToConnect("WEATHER_DESC", response.data.weather[0].description);
					sendMessageToConnect("WEATHER_ICON", ICON_MAP[response.data.weather[0].icon]);
				})
				.catch((error) => {
					console.error("[OPEN_WEATHER] Error fetching weather data: ", error);
				});
				break;
		}
	});

const ICON_MAP = {
	"01d" : "clear-day",
	"01n" : "clear-night",
	"02d" : "partly-cloudy-day",
	"02n" : "partly-cloudy-night",
	"03d" : "cloudy",
	"03n" : "cloudy",
	"04d" : "cloudy",
	"04n" : "cloudy",
	"09d" : "rain",
	"09n" : "rain",
	"10d" : "rain",
	"10n" : "rain",
	"11d" : "thunderstorm",
	"11n" : "thunderstorm",
	"13d" : "snow",
	"13n" : "snow",
	"50d" : "fog",
	"50n" : "fog"
	};

// Use this function to send messages to ProtoPie Connect
function sendMessageToConnect(messageId, value) {

    console.log(`[PP-CONNECT] Sending message '${messageId}:${value}' to ProtoPie Connect`);

    ppConnect.emit("ppMessage", {
      messageId,
      value
    });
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

