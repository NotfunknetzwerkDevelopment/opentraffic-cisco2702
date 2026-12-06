"""Root-run software composition: pinned V6 generic exporter -> separate matched RX.

No independent PHY implementation pass, no ITS-G5 application or RF result.
Requires a successful prepare_hierarchy.py report and the pinned local prefix.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import struct
import sys
import threading
import zlib
from runtime_paths_v4 import BASE, PREFIX, inside, new_job, package_origin
from graph_check_v1 import check_generated

PROJECT_ROOT = BASE.parents[3]
GENERATION_BASE = PROJECT_ROOT / "private/work/hackrf-next-3.358/iq-source-runtime"
HIERARCHY_REPORT_SHA256 = "2c9628e7ada2c85381ecec28ac9e788bc7812c705465177e31c77716029bebd3"
GRAPH_MANIFEST_SHA256 = "89fd84ff948fecac1062554715b336c8e0b7e9189f203fc135c5da6bc4ee4a24"
HIERARCHY_SHA256 = "b8247da806f68b6c03627eba21f5e2044c382edcd048a50b7ba3ccb9e63ea338"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run-name", required=True)
    parser.add_argument("--hierarchy-report", required=True)
    parser.add_argument("--input-manifest", required=True)
    parser.add_argument("--manifest-sha256", required=True)
    args = parser.parse_args()
    job = new_job(args.run_name, "runs")
    iq_generated = False
    try:
        hp = Path(args.hierarchy_report).resolve()
        if not inside(GENERATION_BASE / "generation", hp) or hp.name != "report.json":
            raise ValueError("Use own project generation report")
        hb = hp.read_bytes()
        if sha(hb) != HIERARCHY_REPORT_SHA256:
            raise ValueError("Pinned original hierarchy report changed")
        hr = json.loads(hb)
        module_path = Path(hr["generated"]["path"]).resolve()
        if not hr.get("ok") or not hr.get("documentation_worker_disabled") \
                or hr.get("runtime_helper_revision") != 3 \
                or Path(hr.get("prefix", "")).resolve() != PREFIX.resolve() \
                or not hr["graph_check"]["exact_upstream_edges"] \
                or not inside(hp.parent / "hierarchy", module_path):
            raise ValueError("Invalid hierarchy provenance")
        code = module_path.read_bytes()
        if sha(code) != HIERARCHY_SHA256 or sha(code) != hr["generated"]["sha256"]:
            raise ValueError("Generated module changed")
        mb = (GENERATION_BASE / "upstream-graph-manifest.json").read_bytes()
        if sha(mb) != GRAPH_MANIFEST_SHA256 or sha(mb) != hr["manifest_sha256"]:
            raise ValueError("Graph manifest changed")
        graph_check = check_generated(code.decode("utf-8"), json.loads(mb))
        # Own V6 has only stdlib imports. Origin/pin/size/FCS guards precede DSP.
        template = BASE / "offline_iq_template_v6.py"
        source = template.read_bytes()
        if sha(source) != "2be20e4abb65e02b039408526a0a21674268744b44dd076acb1e8d07e1ef154b":
            raise ValueError("Pinned V6 source changed")
        tx = load_module("own_offline_iq_template_v6", template)
        preflight_psdu, input_binding = tx.load_psdu(args.input_manifest, args.manifest_sha256)
        shape = tx.shape_for_length(len(preflight_psdu))
        expected_burst_samples = shape["tagged_burst_samples"]
        expected_file_samples = shape["samples"]
        package_origin("gnuradio")
        package_origin("ieee802_11")
        from gnuradio import gr, blocks
        import ieee802_11
        import numpy as np
        import pmt
        if not gr.version().startswith("3.10.12.0"):
            raise ValueError("Unexpected GNU Radio version")
        if Path(gr.prefix()).resolve() != (PREFIX / "Library").resolve():
            raise ValueError("Unexpected manual GNU Radio prefix")
        # Process-local software preference only, never persisted to device/config.
        gr.prefs().set_bool("ControlPort", "on", False)
        phy_class = load_module("wifi_phy_hier", module_path).wifi_phy_hier
        tx_arguments = ["--run-name", args.run_name, "--input-manifest", args.input_manifest,
                        "--manifest-sha256", args.manifest_sha256]
        tx.main(tx_arguments)
        txdir = template.parent / "generated" / args.run_name
        iq = (txdir / "synthetic-10MHz.sigmf-data").read_bytes()
        expected = (txdir / "expected-psdu.bin").read_bytes()
        txmanifest = json.loads((txdir / "manifest.json").read_bytes())
        iq_generated = True
        if sha(iq) != txmanifest["IQ_sha256"] or sha(expected) != txmanifest["PSDU_sha256"]:
            raise ValueError("TX output hash binding")
        if expected != preflight_psdu or txmanifest.get("input_profile") != "own-synthetic" \
                or txmanifest.get("input_binding") != input_binding \
                or txmanifest.get("FCS_included") is not True \
                or txmanifest.get("FCS_appended_by_PHY") is not False \
                or txmanifest.get("exporter_revision") != 6 \
                or txmanifest.get("samples") != expected_file_samples \
                or txmanifest.get("bytes") != expected_file_samples * 8 \
                or len(iq) != expected_file_samples * 8 \
                or txmanifest["tagged_burst_samples"] != expected_burst_samples:
            raise ValueError("Pinned PSDU/rolloff2 source-profile mismatch")
        fcs = struct.unpack("<I", expected[-4:])[0]
        if fcs != zlib.crc32(expected[:-4]) & 0xffffffff:
            raise ValueError("Own PSDU FCS")
        samples = np.frombuffer(iq, dtype="<c8")
        if samples.size != expected_file_samples or not np.isfinite(samples).all():
            raise ValueError("CF32LE input shape")
        event = threading.Event()

        class Decoded(gr.basic_block):
            def __init__(self):
                gr.basic_block.__init__(self, name="own_matched_rx", in_sig=None, out_sig=None)
                self.frames = []
                self.error = None
                self.message_port_register_in(pmt.intern("in"))
                self.set_msg_handler(pmt.intern("in"), self.receive)

            def receive(self, message):
                try:
                    value = bytes(pmt.u8vector_elements(pmt.cdr(message)))
                    self.frames.append(value)
                    if len(self.frames) != 1 or value != expected[:-4]:
                        raise ValueError("Matched RX bytes/count differ")
                except Exception as error:
                    self.error = str(error)
                finally:
                    event.set()

        receiver = gr.top_block("own_file_only_matched_rx")
        source_block = blocks.vector_source_c(samples.tolist(), False)
        phy = phy_class(bandwidth=10e6, chan_est=ieee802_11.LS,
                        encoding=ieee802_11.Encoding(0), frequency=5.9e9,
                        sensitivity=0.56)
        sink = blocks.null_sink(gr.sizeof_gr_complex)
        decoded = Decoded()
        receiver.connect(source_block, (phy, 0))
        receiver.connect((phy, 0), sink)
        receiver.msg_connect(phy, "mac_out", decoded, "in")
        receiver.start()
        try:
            if not event.wait(15):
                raise TimeoutError("No matched software RX frame")
        finally:
            receiver.stop()
            receiver.wait()
        if decoded.error or len(decoded.frames) != 1:
            raise RuntimeError(decoded.error or "Matched frame count")
        received = decoded.frames[0]
        with (job / "decoded-mpdu-no-fcs.bin").open("xb") as f:
            f.write(received)
        result = {"ok": True, "kind": "finite software TX file and separate matched GR RX",
                  "prefix": str(PREFIX), "GNU_Radio": gr.version(),
                  "generation_report": {"path": str(hp), "sha256": sha(hb)},
                  "generated_module_sha256": sha(code), "graph_check": graph_check,
                  "runtime_helper_revision": 5, "V6_template_sha256": sha(source),
                  "input_profile": "own-synthetic", "input_binding": input_binding,
                  "IQ_directory": str(txdir),
                  "IQ_bytes": len(iq), "IQ_samples": int(samples.size), "IQ_sha256": sha(iq),
                  "PSDU_bytes_including_FCS": len(expected), "PSDU_sha256": sha(expected),
                  "received_bytes_without_FCS": len(received), "received_sha256": sha(received),
                  "matched_frames": 1, "matched_bytes_equal": True,
                  "independent_PHY_decoder_pass": False,
                  "CAM_body_encoded_or_validated": False,
                  "CAM_service_conformance_proved": False, "standard_conformance_proved": False,
                  "RF_validated": False, "hardware_access": False,
                  "RF_transmitted": False, "physical_sample_clock_measured": False,
                  "limits": ["Matched TX/RX share gr-ieee802-11 implementation.",
                             "Caller manifest declares own-synthetic provenance; DSP does not validate its CAM codec/service assertions.",
                             "File rate metadata is not a measured DAC/RF clock."]}
        (job / "report.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
        print(json.dumps(result))
    except BaseException as error:
        (job / "failure.json").write_text(json.dumps({"ok": False,
            "kind": type(error).__name__, "message": str(error),
            "IQ_generated_before_failure": iq_generated,
            "hardware_access": False, "RF_transmitted": False}, indent=2) + "\n", encoding="utf-8")
        raise


if __name__ == "__main__":
    main()
