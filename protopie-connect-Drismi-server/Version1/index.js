/* VERSION 1: CLIENT; SE DRISMI-SERVER MODIFICABILE: interazione diretta con Protopie connect
 * 1. Make sure to install dependencies with
 * 
 * 		npm install
 *
 * 2. Add your Open Weather API Key on line 66
 *
 * 3. Run this file with
 *
 *		npm start
 *
 */

const io = require("socket.io-client");
const moment = require("moment");
const axios = require("axios");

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

// =========> Successful connection to ProtoPie Connect. do app stuff here

	})
	.on( "ppMessage", (message) => {
		console.log('[PP-CONNECT] Received a message from ProtoPie Connect', message);

// =========> Handle incoming messages from ProtoPie Connect here


			switch (message.messageId) {
				case "GET_TIME":
					sendMessageToConnect( "TIME", moment().format("h:mm A"));
					break;
				case "GET_DATE":
					sendMessageToConnect( "DATE", moment().format("dddd MMMM D"));
					break;
				case "GET_WEATHER":
					axios.get("https://api.openweathermap.org/data/2.5/weather?lat=43.653225&lon=-79.383186&appid=YOUR_SECRET_API_KEY_HERE&units=metric")
						.then( function(response) {
							sendMessageToConnect( "CURRENT_TEMP", response.data.main.temp);
							sendMessageToConnect( "FEELS_LIKE_TEMP", response.data.main.feels_like);
							sendMessageToConnect( "HUMIDITY", response.data.main.humidity);
							sendMessageToConnect( "WEATHER_DESC", response.data.weather[0].description);
							sendMessageToConnect( "WEATHER_ICON", ICON_MAP[response.data.weather[0].icon]);
						})
						.catch(function(error) {
							console.log("[OPEN_WEATHER] Error:", error);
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

