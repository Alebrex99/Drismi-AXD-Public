import asyncio, socketio
from aiohttp import web
from pathlib import Path

sio = socketio.AsyncServer(cors_allowed_origins="*")
app = web.Application()
sio.attach(app)

#----------------------API PER CREAZIONE LAYER MAPBOX----------------------
# Definisci il percorso alla directory dei file statici
static_dir = Path(__file__).parent / 'static'

# Route per servire il file HTML principale
async def index(request):
    return web.FileResponse(static_dir / 'map.html')

app.router.add_get('/', index)

# Route per servire i file statici (es. CSS, JS)
app.router.add_static('/static/', path=static_dir, name='static')

#SERVING STATIC FILES IN SOCKET.IO
static_files = {
    '/': 'latency.html',
    '/static/socket.io.js': 'static/socket.io.js',
    '/static/style.css': 'static/style.css',
}
#app.router.add_static(static_files)
#--------------------------------------------------------------------

#Quando un qualunque client si connette, viene chiamato questo evento
@sio.event
async def connect(sid, environ):
    print("Client connected:", sid)

#EVENTO PER MAP BOX: quando il browser si connette con socket usando map.js
#biogna inserire l'evento in ascolto anche qui perchè i dati arrivano dal CLIENT DRISMI
@sio.event
async def updateMapLng(sid, data):
    print("Received on mapbox Lng:", data)
    await sio.emit("updateMapLng", data)

@sio.event
async def updateMapLat(sid, data):
    print("Received on mapbox Lat:", data)
    await sio.emit("updateMapLat", data)

@sio.event
async def updateMapAngle(sid, data):
    print("Received on mapbox Angle:", data)
    await sio.emit("updateMapAngle", data)


#---------------EVENTI PER PROTOPIE: ascolto dal client DRISMI---------------
@sio.event
async def start(sid, data):
    print("START command received")
    #collegare qui, quando ricevo lo start, l'ascolto sull'evento

@sio.event
async def carTelemetry_speed(sid, data):
    print("speed", data)
    await sio.emit("carTelemetry_speed", data)

@sio.event
async def carTelemetry_gear(sid, data):
    print("gear", data)
    await sio.emit("carTelemetry_gear", data)

@sio.event
async def carTelemetry_power(sid, data):
    print("power", data)
    await sio.emit("carTelemetry_power", data)

@sio.event
async def carTelemetry_rpm(sid, data):
    print("rpm: ", data)
    await sio.emit("carTelemetry_rpm", data)

@sio.event
async def updateDiscX(sid, data):
    print("disc X: ", data)
    await sio.emit("updateDiscX", data)

@sio.event
async def updateDiscY(sid, data):
    print("disc Y: ", data)
    await sio.emit("updateDiscY", data)

@sio.event
async def updateDiscYAW(sid, data):
    print("disc YAW: ", data)
    await sio.emit("updateDiscYAW", data)

@sio.event
async def disconnect(sid):
    print("Client disconnected:", sid)

#@sio.event
#async  def Sim_step(sid, data):
#    print("Received on Sim_step:", data)

if __name__ == "__main__":
    web.run_app(app, host = "localhost",port = 3000)