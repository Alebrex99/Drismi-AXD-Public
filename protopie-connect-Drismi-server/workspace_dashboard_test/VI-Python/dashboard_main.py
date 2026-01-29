import socket, struct, socketio
import math
from geographiclib.geodesic import Geodesic
import asyncio, socketio
from aiohttp import web
import math

# Socket.io Server setup
sio = socketio.Client()

@sio.event
def connect():
    print("Socket.IO Client: Connected to server.")
@sio.event
def disconnect():
    print("Socket.IO Client: Disconnected from server.")

sio.connect("http://localhost:3000")

def main():
    # Creating UDP connection with DriSMi
    UDP_IP = "192.168.0.98"
    UDP_PORT = 30099
    n_variabili = 11 # Number of variables received from simulator
    timeout = 10
    buffer_size = 8*(n_variabili)
    codifica_ricezione = '<' + str(n_variabili) + 'd'

    sock = socket.socket(family=socket.AF_INET, type=socket.SOCK_DGRAM)
    sock.bind((UDP_IP, UDP_PORT))
    sock.settimeout(timeout)

    print(f"Listening for Vehicle data on port {UDP_PORT}...")
    # Choose if performing a test or not. During test, the UDP communication is off
    test = True
    counter = 0

    if test:
        # Writing data in a txt file
        with open('/Users/lore/General_Lore/Dashboard/output.txt','a') as file:
            while True:
                data, addr = sock.recvfrom(buffer_size)
                converted_data = list(struct.unpack(codifica_ricezione, data))

                #speed = float("{:.12f}".format(converted_data[0])) # km/h
                #x_pos = float("{:.12f}".format(converted_data[1])) # m
                #y_pos = float("{:.4f}".format(converted_data[2])) # m

                #vehicle_data = str(str(speed) + ',' + str(x_pos) + ',' + str(y_pos))
                #file.write(''.join(map(str, vehicle_data)) + '\n')

                # Transferring data to Socket.IO server
                #sio.emit("carTelemetry_speed", converted_data[0])

                power = 0
                if converted_data[2] > 0:
                    power = -converted_data[2]
                elif converted_data[3] > 0:
                    power = converted_data[3]
                elif converted_data[3] > 0 and converted_data[2] > 0:
                    power = converted_data[3]

                # Vehicle
                sio.emit("carTelemetry_speed", converted_data[1])
                sio.emit("carTelemetry_gear", converted_data[0])
                sio.emit("carTelemetry_power", power)
                sio.emit("carTelemetry_rpm", converted_data[4])

                # Mapbox
                sio.emit("updateMapLng", format(converted_data[6], '.5f')) #lng
                sio.emit("updateMapLat", format(converted_data[5], '.5f')) #lat
                sio.emit("updateMapAngle", -converted_data[7]*180/math.pi + 90) #angle, yaw global

                # Disc frame
                sio.emit("updateDiscX", -2.1) #converted_data[8])
                sio.emit("updateDiscY", 2.1) #converted_data[9])
                sio.emit("updateDiscYAW", -0.5*180/math.pi) #converted_data[10]*180/math.pi) #yaw local

                counter += 1
             


    else:
        # If test define manually position and angle to update position and orientation
        converted_data = "10,0.0,0.0"

        # Transferring data to Socket.IO server
        sio.emit("carTelemetry_speed", {"vehicle_data": converted_data})


if __name__ == "__main__":
    main()
