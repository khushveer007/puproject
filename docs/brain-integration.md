# Brain integration status

The game now has a working brain-service boundary and a small reduced lure-response circuit. Start it with

```sh
python3 brain_service.py
```

Then start the room server with

```sh
BRAIN_SERVICE_URL=http://127.0.0.1:8765 npm run server
```

The room sends lure events to `POST /decide`. If the service is absent, slow or returns invalid data, the room uses a deterministic fallback and records whether the decision came from `service` or `fallback` in the experiment log.

## What this circuit does

The reduced circuit has feeding, avoidance and short-lived memory variables. A lure supplies the feeding input. Repeated lure outcomes supply a small avoidance input. The service returns an investigation decision, priority and both output values. This provides a reproducible integration target for the game and a place to measure latency.

It is an engineering reduction. It is not the complete *Drosophila melanogaster* connectome simulation and it does not claim biological equivalence.

## Published model validation gate

The published Shiu model remains a separate validation step. Keep its repository and its large connectivity files outside this project, run the full-model trial in its documented Python/Brian2 environment, and compare its selected feeding response with this circuit before making it a live room dependency. Do not commit the model's hundreds of megabytes of data to the game repository.

The first evidence to collect is

1. Sugar-like activation increases the feeding output.
2. Adding a bitter-like input suppresses the feeding decision.
3. A reduced trial is fast enough for the room response deadline.
4. A delayed or unavailable service leaves the game playable through the deterministic fallback.

## Local full-model smoke test

The public model can be checked without adding its large connectivity files to this repository. After preparing the model's documented Brian2 environment, run

```sh
python3 brain/validate_published_model.py --model-dir /path/to/Drosophila_brain_model --duration-ms 10
```

The script loads the 783 connectivity materialization, performs a short active-versus-silenced trial and reports load size, spikes and elapsed time. This is a structural smoke test. It deliberately does not label neuron index `0` as sugar or bitter. That mapping must come from the model's published experiment before the game reports a biological comparison.

The local smoke test completed on December 23, 2026 with a 10 ms trial. It loaded 138,639 neurons and 15,091,983 synapses. The active trial took 2,874 ms and the silenced trial took 2,242 ms. Both emitted one recorded spike in this indexed-neuron check. These timings are useful engineering evidence, not a real-time performance claim for the full model.

The repository's architecture decisions describe the service contract, fallback policy and experiment log.
