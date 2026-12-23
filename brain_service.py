#!/usr/bin/env python3
"""Small reduced lure-response circuit for the Afterfall prototype.

This service is an engineering adapter. It is not a biological fruit fly brain
and it does not claim to reproduce the full connectome model. It exposes the
same event contract that the room server uses, so the published Brian2 model
can replace this circuit after validation and latency measurements.
"""

from __future__ import annotations

import argparse
import json
import math
import time
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any


@dataclass
class ReducedFlyCircuit:
    feeding: float = 0.0
    avoidance: float = 0.0
    memory: float = 0.0

    def step(self, sugar: float, bitter: float, dt: float = 0.01) -> tuple[float, float]:
        """Advance a leaky integrate-and-fire-inspired two-output circuit."""
        sugar = max(0.0, min(1.0, sugar))
        bitter = max(0.0, min(1.0, bitter))
        self.feeding += dt * ((sugar * 1.35 + self.memory * .22) - self.feeding) / .08
        self.avoidance += dt * ((bitter * 1.55 + self.feeding * .08) - self.avoidance) / .06
        self.memory += dt * (self.feeding * .18 - self.memory) / .8
        return max(0.0, min(1.0, self.feeding)), max(0.0, min(1.0, self.avoidance))

    def decide(self, intensity: float, repeated: int, seed: int) -> dict[str, Any]:
        # A repeated failed lure supplies a small bitter/avoidance signal.
        bitter = min(1.0, max(0, repeated) / 4 * .55)
        sugar = max(0.0, min(1.0, intensity))
        feeding = avoidance = 0.0
        for _ in range(100):
            feeding, avoidance = self.step(sugar, bitter)
        jitter = math.sin(seed * 0.0001) * .025
        priority = max(0.0, min(1.0, feeding - avoidance + jitter))
        return {
            "investigate": bool(priority >= .24),
            "priority": round(priority, 6),
            "feeding_output": round(feeding, 6),
            "avoidance_output": round(avoidance, 6),
        }


class Handler(BaseHTTPRequestHandler):
    circuit = ReducedFlyCircuit()

    def _json(self, status: int, payload: dict[str, Any]) -> None:
        data = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._json(200, {"ok": True, "circuit": "reduced-lure-response"})
        else:
            self._json(404, {"error": "not found"})

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/decide":
            self._json(404, {"error": "not found"})
            return
        try:
            length = int(self.headers.get("content-length", "0"))
            value = json.loads(self.rfile.read(length))
            result = self.circuit.decide(float(value.get("intensity", 0)), int(value.get("repeated", 0)), int(value.get("seed", 0)))
            self._json(200, result)
        except (ValueError, TypeError, json.JSONDecodeError) as error:
            self._json(400, {"error": str(error)})

    def log_message(self, _format: str, *_args: Any) -> None:
        return


def benchmark(trials: int) -> None:
    started = time.perf_counter()
    circuit = ReducedFlyCircuit()
    decisions = [circuit.decide(1.0, i % 5, i) for i in range(trials)]
    elapsed = (time.perf_counter() - started) * 1000
    print(json.dumps({"trials": trials, "elapsed_ms": round(elapsed, 3), "mean_ms": round(elapsed / trials, 6), "last": decisions[-1]}))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--benchmark", type=int)
    args = parser.parse_args()
    if args.benchmark:
        benchmark(args.benchmark)
        return
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"Afterfall reduced brain service listening on http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
