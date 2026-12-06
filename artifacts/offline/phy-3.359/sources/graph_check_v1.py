"""Unchanged own graph-check functions copied from pinned prepare_hierarchy_v3.

No hierarchy generation or runtime setup. Source pin is in source-preparation.json.
"""
import ast


def normalized_expected(manifest):
    result = []
    for a, ap, b, bp in manifest["connections"]:
        def endpoint(name, port):
            if name in manifest["ports"]:
                return ["self", manifest["ports"][name]["port"]]
            return [name, str(port)]
        kind = "connect" if ap.isdigit() and bp.isdigit() else "msg_connect"
        result.append([kind, *endpoint(a, ap), *endpoint(b, bp)])
    return sorted(result)


def check_generated(source, manifest):
    tree = ast.parse(source)
    edges, imports = [], []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imports.extend(a.name for a in node.names)
        elif isinstance(node, ast.ImportFrom):
            imports.append(node.module or "")
            if node.module == "gnuradio":
                for alias in node.names:
                    if alias.name not in {"gr", "blocks", "digital", "fft", "filter",
                                          "eng_notation"}:
                        raise ValueError("Unexpected GNU Radio import " + alias.name)
        if not isinstance(node, ast.Call) or not isinstance(node.func, ast.Attribute):
            continue
        if not (isinstance(node.func.value, ast.Name) and node.func.value.id == "self"):
            continue
        if node.func.attr not in {"connect", "msg_connect"}:
            continue
        if len(node.args) != 2:
            raise ValueError("Expected upstream two-endpoint connections")
        edge = []
        for arg in node.args:
            if not isinstance(arg, ast.Tuple) or len(arg.elts) != 2:
                raise ValueError("Expected generated endpoint tuple")
            block, port = arg.elts
            if isinstance(block, ast.Name) and block.id == "self":
                name = "self"
            elif isinstance(block, ast.Attribute) and isinstance(block.value, ast.Name) \
                    and block.value.id == "self":
                name = block.attr
            else:
                raise ValueError("Unexpected generated block expression")
            edge.extend((name, str(ast.literal_eval(port))))
        edges.append([node.func.attr, *edge])
    forbidden = {"uhd", "osmosdr", "soapysdr", "soapy", "iio", "qtgui", "qtpy",
                 "pyqt5", "pyqt6", "pyside2", "pyside6", "tkinter", "gi", "socket",
                 "serial", "usb", "hackrf", "libhackrf", "zeromq", "network"}
    for name in imports:
        if forbidden.intersection(name.lower().split(".")):
            raise ValueError("Unexpected generated import " + name)
    if sorted(edges) != normalized_expected(manifest):
        raise ValueError("Generated stream/message edges differ from pinned upstream")
    classes = [n for n in tree.body if isinstance(n, ast.ClassDef)]
    if len(classes) != 1 or classes[0].name != "wifi_phy_hier":
        raise ValueError("Expected only wifi_phy_hier class")
    if any(isinstance(n, (ast.If, ast.Expr)) and
           not (isinstance(n, ast.Expr) and isinstance(n.value, ast.Constant))
           for n in tree.body):
        raise ValueError("Unexpected executable module-level statement")
    return {"connections": len(edges), "imports": imports,
            "exact_upstream_edges": True}

