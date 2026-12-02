#!/usr/bin/env python3
"""Stand-in for Makad's C0 (the Pi 5) so Makad Control can connect.

    pip install websockets
    python scripts/c0_bridge.py

Listens on 0.0.0.0:8765. Prints each command, answers ping with pong, and
acks everything else. It does not send a pose, so the console keeps
simulating the base. See the protocol section of the README.
"""

import asyncio
import json

import websockets

HOST = "0.0.0.0"
PORT = 8765


async def handler(socket):
    peer = socket.remote_address
    print(f"console connected from {peer}")
    try:
        async for raw in socket:
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue
            if not isinstance(msg, dict) or msg.get("type") != "command":
                continue
            cmd = msg.get("cmd")
            print(f"{cmd} {msg.get('args', {})}")
            if cmd == "ping":
                reply = {"v": 1, "src": "c0", "type": "pong", "id": msg.get("id")}
            else:
                reply = {"v": 1, "src": "c0", "type": "ack", "id": msg.get("id"), "ok": True}
            await socket.send(json.dumps(reply))
    except websockets.ConnectionClosed:
        print(f"console closed {peer}")


async def main():
    async with websockets.serve(handler, HOST, PORT):
        print(f"C0 bridge on ws://{HOST}:{PORT}")
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
