//import {smoothMoveMarker} from './marker.js'; // Importa la funzione smoothMoveMarker dal file marker.js volendo
//import { io } from '/static/node_modules/socket.io-client/dist/socket.io.esm.min.js';
// Inizializza Mapbox
mapboxgl.accessToken = 'your mapbox access token here'; //replace with your Mapbox access token
//pk.eyJ1IjoiYWxlYnJleCIsImEiOiJjbThweWVpYjkwNnZjMmlzY25wcWFhdDU3In0.kXcUSODHAV2YL7g6mROb6w
const map = new mapboxgl.Map({
    container: 'map', // container ID
    style: 'mapbox://styles/mapbox/dark-v11?optimize=true', // style URL
    //style: 'static/streets-v12.json',
    center: [9.1611213, 45.5024617], // starting position [lng, lat]. Note that lat must be set between -90 and 90
    zoom: 18, // starting zoom
    pitch: 60, // map pitch angle
});

//MARKER CREATION

const carElement = document.createElement('div');
carElement.style.backgroundImage = "url('/static/images/car_topview.svg')";
carElement.style.width = '90px';
carElement.style.height = '90px';
carElement.style.backgroundSize = 'contain'; 
carElement.style.backgroundRepeat = 'no-repeat';
carElement.style.backgroundPosition = 'center';
carElement.style.transformOrigin = 'center'; // Per gestire la rotazione
carElement.className = 'marker';

carElement.addEventListener('click', () => {
    window.alert('Marker clicked!');
});
let marker =  new mapboxgl.Marker(carElement).setLngLat([9.1611213, 45.5024617]).addTo(map); //carElement

// Se vuoi utilizzare Socket.IO per ricevere dati dal server, includi la libreria Socket.IO nel file HTML (vedi sotto)
// e connettiti al server:
const socket = io('http://localhost:3000'); // Modifica l'URL se necessario

// ricevere aggiornamenti di latitudine e longitudine da un evento del server
let lng =null;
let lat =null;
let angle=null;
let speed = null;

socket.on('updateMapLng', (data) => {
    console.log("Mapbox Lng:", data);
    // Supponendo che data contenga proprietà lat e lng
    lng = data;
    updateMapPosition();
});
socket.on('updateMapLat', (data) => {
    //console.log("Mapbox Lat:", data);
    // Supponendo che data contenga proprietà lat e lng
    lat = data;
    updateMapPosition();
});
socket.on('updateMapAngle', (data) => {
    //console.log("Mapbox Angle:", data);
    // Supponendo che data contenga proprietà lat e lng
    angle = data;
    updateMapPosition();
});

socket.on("carTelemetry_speed", (data) => {
    //console.log("carTelemetry_speed: ", message);
    speed = data;
});

async function updateMapPosition(){
    if(lng == null || lat == null){
        return;
    }

     // Create a marker at the map's center
    let currentPos = marker.getLngLat().toArray();
    centerCoordinates = [lng, lat];
    if(speed < 10){speed = 10}
    smoothMoveMarker(marker, currentPos, centerCoordinates, 1000*10/(speed*1)); // Smooth transition over 1 second
    //marker.setLngLat(centerCoordinates);
    // Aggiorna l'orientamento del marker ruotando la cartina
    // Supponiamo che 'angle' contenga il bearing in gradi
    marker.getElement().style.transform = `rotate(${angle}deg)`;
    
    map.easeTo({
        center: [lng, lat],
        bearing: angle,
        duration: 500,
        easing: function (t) { return t * (2 - t); }
    });
}


// SMOOTHING MARKER ON MAP
function smoothMoveMarker(marker, start, end, duration) {
    var startTime = null;

    function animateMarker(timestamp) {
        if (!startTime) startTime = timestamp;
        var progress = timestamp - startTime;
        var t = Math.min(progress / duration, 1);
        var newPosition = interpolatePosition(start, end, t);
        marker.setLngLat(newPosition);

        if (t < 0.1) {
            requestAnimationFrame(animateMarker);
        }
    }

    requestAnimationFrame(animateMarker);
}
function interpolatePosition(start, end, t) {
    return [
        start[0] + (end[0] - start[0]) * t,
        start[1] + (end[1] - start[1]) * t
    ];
}
