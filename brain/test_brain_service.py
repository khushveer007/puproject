import json
import subprocess
import sys
import unittest

from brain_service import ReducedFlyCircuit


class ReducedCircuitTests(unittest.TestCase):
    def test_sugar_drives_investigation(self):
        result = ReducedFlyCircuit().decide(1.0, 0, 1)
        self.assertTrue(result["investigate"])
        self.assertGreater(result["feeding_output"], result["avoidance_output"])

    def test_repeated_bitter_signal_reduces_priority(self):
        circuit = ReducedFlyCircuit()
        fresh = circuit.decide(1.0, 0, 1)
        repeated = circuit.decide(1.0, 4, 1)
        self.assertLess(repeated["priority"], fresh["priority"])

    def test_benchmark_is_json(self):
        output = subprocess.check_output([sys.executable, "brain_service.py", "--benchmark", "8"], text=True)
        payload = json.loads(output)
        self.assertEqual(payload["trials"], 8)
        self.assertGreaterEqual(payload["mean_ms"], 0)


if __name__ == "__main__":
    unittest.main()
