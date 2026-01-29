using System.Collections;
using System.Collections.Generic;
using UnityEngine;

using System;
using SocketIOClient.Newtonsoft.Json;

public class SocketIOManager : MonoBehaviour
{
    public SocketIOUnity socket;

    [Header("References")]
    [SerializeField] private VolvoCars.Data.GearLeverIndication gear = default;
    [SerializeField] private VolvoCars.Data.Velocity velocity = default;
    [SerializeField] private VolvoCars.Data.Acceleration acceleration = default;



    Action<int> gearAction;
    Action<float> velocityAction;
    Action<float> accelerationAction;



    void Start() // This is Unity's way of saying run this when starting 
    {
        setUpSocketIO();
        subscribeCarData();
    }

    void Update() // This is Unity's way of saying run this on every frame
    {
    }

    void OnDestroy() // This is Unity's way of saying run this when ending 
    {
        socket.Disconnect();
    }

    private void setUpSocketIO()
    {
        Debug.Log("Init Socket");

        var uri = new Uri("http://localhost:9981"); // If ProtoPie Connect is on the same PC this should work for connecting with ProtoPie Connect. 
        // var uri = new Uri("http://192.168.68.56:9981"); // If ProtoPie Connect is running on a different PC in the network, input ProtoPie Connect's IP address (e.g. http://192.168.68.56:9981).

        socket = new SocketIOUnity(uri);
        socket.JsonSerializer = new NewtonsoftJsonSerializer();

        socket.OnConnected += (sender, e) =>
        {
            Debug.Log("socket.OnConnected");
        };
        socket.OnDisconnected += (sender, e) =>
        {
            Debug.Log("disconnect: " + e);
        };
        socket.OnReconnectAttempt += (sender, e) =>
        {
            Debug.Log($"{DateTime.Now} Reconnecting: attempt = {e}");
        };

        Debug.Log("Connecting...");
        socket.Connect();

        socket.OnUnityThread("ppMessage", (data) =>
        {
            Debug.Log(data.ToString());
        });
    }

    private void subscribeCarData() // We're subscribing to some car data provided in this Unity template
    {
        gearAction = gearInt =>
        {
            /*
                gearInt = {
	                0 : P
                    1 : R
                    2 : N
                    3 : D
	            }
	        */
            sendPPMessage("carTelemetry_gear", gearInt.ToString());
        };
        gear.Subscribe(gearAction);

        velocityAction = v =>
        {
            sendPPMessage("carTelemetry_speed", ((int)(3.6f * Mathf.Abs(v) + 0.9f)).ToString());
        };
        velocity.Subscribe(velocityAction);

        accelerationAction = a => 
        {
            sendPPMessage("carTelemetry_acceleration", ((int)(3.6f * Mathf.Abs(a) + 0.9f)).ToString());
        };
        acceleration.Subscribe(accelerationAction);

    }

    private void sendPPMessage(string messageId, string value)
    {
        if (socket.Disconnected)
        {
            return;
        }
        Debug.Log('{'
                + $"\"messageId\": \"{messageId}\"" + ','
                + $"\"value\": \"{value}\"" +
            '}');
        socket.EmitStringAsJSON("ppMessage",
            '{'
                + $"\"messageId\": \"{messageId}\"" + ','
                + $"\"value\": \"{value}\"" +
            '}'
        );
    }
}
