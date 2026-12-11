import test from "node:test";
import assert from "node:assert/strict";
import { Children, isValidElement } from "react";
import { createRuntime } from "./runtime.mjs";

function findInput(element) {
  if (!isValidElement(element)) return;
  if (element.type === "input") return element;
  return Children.toArray(element.props.children).map(findInput).find(Boolean);
}

test("agregar el segundo archivo conserva el primero y oculta la carga de un tercero", () => {
  const { TransferReceiptPicker } = createRuntime().load(
    "components/player-payment/transfer-receipt-picker.tsx",
  );
  const first = new File(["a"], "uno.pdf");
  const second = new File(["b"], "dos.pdf");
  let files = [first];
  let message;
  const render = () =>
    TransferReceiptPicker({
      files,
      input: { current: null },
      onChange: (next) => {
        files = next;
      },
      onError: (error) => {
        message = error;
      },
    });
  const add = (selected) =>
    findInput(render()).props.onChange({ currentTarget: { files: selected, value: "" } });
  add([]);
  assert.deepEqual(files, [first]);
  add([first, second]);
  assert.match(message, /hasta dos/);
  assert.deepEqual(files, [first]);
  add([second]);
  assert.deepEqual(files, [first, second]);
  assert.equal(findInput(render()), undefined);
});
