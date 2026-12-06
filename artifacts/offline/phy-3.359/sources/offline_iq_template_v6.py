"""Own V6 generic finite FILE-ONLY PSDU -> non-HT/10-MHz software IQ.

Caller pins an own-synthetic manifest. Stdlib-only length/hash/FCS preflight
precedes DSP imports. The byte range 4..1528 is a software bound, not proof of
MAC/GN/CAM/OCB/RF validity. Run only through Root's isolated, deadline launcher.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import struct
import stat
import threading
import zlib

PROJECT_ROOT = Path(__file__).resolve().parents[4]
MAX_PSDU_BYTES = 1528
MAX_INPUT_MANIFEST_BYTES = 16384
# ad0598 utils.h: MAX_PAYLOAD1500+28=1528, MAX_SYM511. The mapper only
# checks n_sym<=511 (MCS0 would admit1530), but decode_mac also checks L<=1528.
# This own TX+matched-RX profile deliberately uses the stricter shared bound.
MAX_DATA_SYMBOLS = 511


def shape_for_length(length):
    if type(length) is not int or not 4 <= length <= MAX_PSDU_BYTES:
        raise ValueError("Own software PSDU length must be 4..1528 including FCS")
    data = (16 + 8 * length + 6 + 23) // 24
    if data > MAX_DATA_SYMBOLS:
        raise ValueError("Pinned mapper symbol budget exceeded")
    core = (4 + 1 + data) * 80
    return {"DATA_symbols": data, "DATA_PAD_bits": data * 24 - (16 + 8 * length + 6),
            "nominal_core_samples": core, "tagged_burst_samples": core + 1,
            "samples": core + 1 + 1100, "bytes": (core + 1 + 1100) * 8}


def _project_relative(filename):
    return filename.relative_to(PROJECT_ROOT).as_posix()


def _read_project_file(value, limit, relative_base=None):
    # No URI, UNC/device path, ADS or drive-relative path; no unbounded read.
    if not isinstance(value, str) or not value or "\x00" in value:
        raise ValueError("An explicit project file path is required")
    if (value.startswith(("\\\\", "//")) or
            re.match(r"^[A-Za-z][A-Za-z0-9+.-]*://", value) or
            re.match(r"^[A-Za-z]:($|[^\\/])", value) or
            ":" in re.sub(r"^[A-Za-z]:", "", value)):
        raise ValueError("Only regular local project file paths are accepted")
    candidate = Path(value)
    if not candidate.is_absolute():
        candidate = (relative_base or PROJECT_ROOT) / candidate
    resolved = candidate.resolve(strict=True)
    try:
        resolved.relative_to(PROJECT_ROOT)
    except ValueError as error:
        raise ValueError("Resolved input is outside the project") from error
    information = resolved.stat()
    if not stat.S_ISREG(information.st_mode) or not 0 < information.st_size <= limit:
        raise ValueError("Input must be a bounded regular file")
    with resolved.open("rb") as stream:
        data = stream.read(limit + 1)
    if len(data) != information.st_size or len(data) > limit:
        raise ValueError("Input length changed or exceeded its budget")
    return resolved, data


def _fcs_checked(psdu):
    shape_for_length(len(psdu))
    found = int.from_bytes(psdu[-4:], "little")
    if found != zlib.crc32(psdu[:-4]) & 0xffffffff:
        raise ValueError("Existing input FCS is invalid; no repair or append")
    return found


def load_psdu(input_manifest, manifest_sha256):
    # This function and all of its callees use Python stdlib only.
    if not (PROJECT_ROOT / "AGENTS.md").is_file() or not (PROJECT_ROOT / "src").is_dir():
        raise ValueError("Template must remain inside this project")
    if not isinstance(manifest_sha256, str) or not re.fullmatch(r"[0-9a-f]{64}", manifest_sha256):
        raise ValueError("Explicit lowercase input manifest SHA256 is required")
    mp, raw = _read_project_file(input_manifest, MAX_INPUT_MANIFEST_BYTES)
    if hashlib.sha256(raw).hexdigest() != manifest_sha256:
        raise ValueError("Input manifest SHA256 differs")
    manifest = json.loads(raw.decode("utf-8"))
    if not isinstance(manifest, dict) or manifest.get("schema") != "notfunk-own-mpdu-phy-input-v2" \
            or manifest.get("origin") != "own-synthetic" \
            or manifest.get("payload_kind") != "complete-ieee80211-mpdu-octets" \
            or manifest.get("container") != "none":
        raise ValueError("Explicit own-synthetic v2 PSDU manifest required")
    filename = manifest.get("payload_file")
    if not isinstance(filename, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,95}", filename) \
            or filename.endswith((".", " ")) \
            or filename.split(".")[0].upper() in {"CON", "PRN", "AUX", "NUL", *["COM" + str(n) for n in range(1, 10)], *["LPT" + str(n) for n in range(1, 10)]}:
        raise ValueError("Payload must be one safe relative basename beside the manifest")
    length = manifest.get("payload_bytes")
    shape_for_length(length)
    pin = manifest.get("payload_sha256")
    if not isinstance(pin, str) or not re.fullmatch(r"[0-9a-f]{64}", pin):
        raise ValueError("Payload SHA256 is required")
    f = manifest.get("fcs")
    if not isinstance(f, dict) or f.get("included") is not True or f.get("bits") != 32 \
            or f.get("bytes") != 4 or f.get("offset") != length - 4 \
            or f.get("wire_octet_order") != "little-endian CRC32":
        raise ValueError("PSDU must already include its four trailing little-endian FCS bytes")
    c = manifest.get("classification")
    if not isinstance(c, dict) or c.get("synthetic") is not True \
            or c.get("standard_conformance_proved") is not False \
            or type(c.get("CAM_body_encoded_or_validated")) is not bool \
            or c.get("CAM_service_conformance_proved") is not False \
            or c.get("RF_validated") is not False:
        raise ValueError("Synthetic provenance must keep service/standard/RF claims false")
    pp, psdu = _read_project_file(filename, MAX_PSDU_BYTES, relative_base=mp.parent)
    if pp.parent != mp.parent or len(psdu) != length or hashlib.sha256(psdu).hexdigest() != pin:
        raise ValueError("Bounded adjacent payload path, length or SHA256 differs")
    fcs = _fcs_checked(psdu)
    return psdu, {"profile": "own-synthetic", "input_schema": "notfunk-own-mpdu-phy-input-v2",
                  "origin": "own-synthetic", "input_manifest": _project_relative(mp),
                  "input_manifest_sha256": manifest_sha256, "input_file": _project_relative(pp),
                  "input_bytes": length, "input_sha256": pin, "FCS_included": True,
                  "FCS_verified_before_DSP": True, "FCS_uint32": fcs,
                  "CAM_body_codec_evidence_declared": c["CAM_body_encoded_or_validated"],
                  "codec_provenance_interpreted_or_verified_by_DSP": False,
                  "CAM_service_conformance_proved": False, "standard_conformance_proved": False,
                  "RF_validated": False}


def main(argv=None):
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--run-name", required=True, help="new directory name only")
    args.add_argument("--input-manifest", required=True, help="own-synthetic v2 project manifest")
    args.add_argument("--manifest-sha256", required=True, help="explicit input manifest SHA256")
    opt = args.parse_args(argv)
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,48}", opt.run_name):
        raise ValueError("A bounded directory name is required")
    base = Path(__file__).resolve().parent
    parent = base / "generated"
    if parent.exists() and parent.resolve().parent != base:
        raise ValueError("Output parent escapes template directory")
    destination = parent / opt.run_name
    if destination.exists():
        raise FileExistsError(destination)

    psdu, input_binding = load_psdu(opt.input_manifest, opt.manifest_sha256)
    shape = shape_for_length(len(psdu))
    data_symbols = shape["DATA_symbols"]
    nominal_core_samples = shape["nominal_core_samples"]
    expected_tagged_samples = shape["tagged_burst_samples"]

    # Only software imports. The generated hierarchy must come from pinned GRC.
    import numpy as np
    import pmt
    from gnuradio import gr, blocks, pdu
    import ieee802_11
    from wifi_phy_hier import wifi_phy_hier

    finished = threading.Event()

    class OneMessage(gr.basic_block):
        def __init__(self):
            gr.basic_block.__init__(self, name="own_one_PSDU", in_sig=None, out_sig=None)
            self.message_port_register_out(pmt.intern("out"))

    class Collector(gr.basic_block):
        def __init__(self):
            gr.basic_block.__init__(self, name="own_finite_IQ", in_sig=None, out_sig=None)
            self.burst = None
            self.error = None
            self.count = 0
            self.message_port_register_in(pmt.intern("in"))
            self.set_msg_handler(pmt.intern("in"), self.receive)

        def receive(self, message):
            try:
                self.count += 1
                if self.count != 1 or not pmt.is_pair(message):
                    raise ValueError("Expected exactly one tagged complex burst")
                burst = np.asarray(pmt.c32vector_elements(pmt.cdr(message)), dtype=np.complex64)
                if int(burst.size) != expected_tagged_samples or not np.isfinite(burst).all():
                    raise ValueError("Invalid or oversized burst")
                self.burst = burst.copy()
            except Exception as error:
                self.error = str(error)
            finally:
                finished.set()

    tb = gr.top_block("own_file_only_10MHz")
    phy = wifi_phy_hier(bandwidth=10e6, chan_est=ieee802_11.LS,
                        encoding=ieee802_11.Encoding(0), frequency=5.9e9,
                        sensitivity=0.56)
    source, collector = OneMessage(), Collector()
    # The bidirectional hierarchy needs its RX stream input. One zero sample is
    # a finite software input, not an SDR source. RX message outputs are unused.
    zero = blocks.vector_source_c([0j], False)
    packet = pdu.tagged_stream_to_pdu(gr.types.complex_t, "packet_len")
    tb.connect(zero, (phy, 0))
    tb.connect((phy, 0), packet)
    tb.msg_connect(source, "out", phy, "mac_in")
    tb.msg_connect(packet, "pdus", collector, "in")
    tb.start()
    try:
        meta = pmt.dict_add(pmt.make_dict(), pmt.intern("crc_included"), pmt.PMT_T)
        source.message_port_pub(pmt.intern("out"), pmt.cons(meta, pmt.init_u8vector(len(psdu), list(psdu))))
        if not finished.wait(15):
            raise TimeoutError("No complete tagged software burst; no file accepted")
    finally:
        tb.stop()
        tb.wait()
    if collector.error or collector.burst is None or collector.count != 1:
        raise RuntimeError(collector.error or "Missing/extra burst")

    if int(collector.burst.size) != expected_tagged_samples:
        raise ValueError("packet_len differs from the pinned MCS0/rolloff profile")

    # Explicit finite guards and deterministic headroom, not a power-in-dBm claim.
    peak = float(np.max(np.abs(collector.burst)))
    if not peak > 0:
        raise ValueError("Zero waveform")
    burst = collector.burst * (0.5 / peak)
    samples = np.concatenate((np.zeros(100, np.complex64), burst,
                              np.zeros(1000, np.complex64))).astype("<c8")
    raw = samples.tobytes(order="C")
    if int(samples.size) != shape["samples"] or len(raw) != shape["bytes"]:
        raise ValueError("Finite waveform exceeds its exact MCS0 geometry")
    parent.mkdir(exist_ok=True)
    if parent.resolve().parent != base:
        raise ValueError("Resolved output parent escapes project template")
    destination.mkdir(exist_ok=False)
    with (destination / "expected-psdu.bin").open("xb") as f:
        f.write(psdu)
    with (destination / "synthetic-10MHz.sigmf-data").open("xb") as f:
        f.write(raw)
    manifest = {
        "status": "SOFTWARE_WAVEFORM_REQUIRES_INDEPENDENT_DECODING",
        "software_only": True, "RF_transmitted": False,
        "exporter_revision": 6, "input_profile": "own-synthetic",
        "input_binding": input_binding, "PSDU_octets_preserved": True,
        "FCS_included": True, "FCS_appended_by_PHY": False,
        "expected_receiver_bytes_without_FCS": len(psdu) - 4,
        "DATA_symbols": data_symbols,
        "DATA_PAD_bits": data_symbols * 24 - (16 + 8 * len(psdu) + 6),
        "nominal_core_samples": nominal_core_samples,
        "expected_tagged_burst_samples": expected_tagged_samples,
        "CAM_body_encoded_or_validated": False, "CAM_service_conformance_proved": False,
        "standard_conformance_proved": False, "RF_validated": False,
        "sample_rate": 10000000, "datatype": "cf32_le",
        "samples": int(samples.size), "bytes": len(raw),
        "tagged_burst_samples": int(collector.burst.size),
        "front_zeros": 100, "tail_zeros": 1000,
        "PSDU_bytes": len(psdu), "MCS": 0, "modulation": "BPSK 1/2",
        "nominal_data_rate_bps": 3000000,
        "PSDU_sha256": hashlib.sha256(psdu).hexdigest(),
        "IQ_sha256": hashlib.sha256(raw).hexdigest(),
        "baseband_center_frequency_measured": False,
        "independent_decoder_pass": False,
        "mapper_MAX_PSDU_shared_RX_bound": MAX_PSDU_BYTES,
        "warning": "Source/runtime/independent decoder separate; input codec provenance is not DSP CAM/service/RF validation."
    }
    with (destination / "manifest.json").open("x", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")
    sigmf = {"global": {"core:datatype": "cf32_le", "core:sample_rate": 10000000,
                         "core:version": "1.0.0",
                         "core:description": "Own synthetic offline baseband; no RF capture"},
             "captures": [{"core:sample_start": 0}], "annotations": []}
    with (destination / "synthetic-10MHz.sigmf-meta").open("x", encoding="utf-8") as f:
        json.dump(sigmf, f, indent=2)
        f.write("\n")
    print(json.dumps(manifest))
    return manifest


if __name__ == "__main__":
    main()
