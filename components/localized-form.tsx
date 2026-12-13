"use client";

import { useLayoutEffect, useRef, type ComponentPropsWithRef } from "react";
import { useLanguage } from "./language";

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
function isField(node: EventTarget): node is Field {
  return (
    node instanceof HTMLInputElement ||
    node instanceof HTMLTextAreaElement ||
    node instanceof HTMLSelectElement
  );
}

// Native constraint messages follow the browser's locale, which can differ
// from the chosen interface. Keep the browser's focus and validity rules.
function translateViolation(field: Field, zh: boolean) {
  field.setCustomValidity("");
  const v = field.validity;
  if (v.valid) return;
  let message = "";
  if (v.badInput) message = zh ? "请输入有效数字。" : "Enter a valid number.";
  else if (v.valueMissing) {
    if (field.type === "checkbox")
      message = zh ? "请先勾选此项进行确认。" : "Check this box to confirm.";
    else if (field instanceof HTMLSelectElement) message = zh ? "请选择一项。" : "Choose an option.";
    else message = zh ? "请填写此项。" : "Complete this field.";
  } else if (!(field instanceof HTMLSelectElement)) {
    if (v.tooShort)
      message = zh
        ? `请至少输入 ${field.minLength} 个字符。`
        : `Enter at least ${field.minLength} characters.`;
    else if (v.tooLong)
      message = zh
        ? `最多输入 ${field.maxLength} 个字符。`
        : `Enter up to ${field.maxLength} characters.`;
    else if (field instanceof HTMLInputElement) {
      if (v.rangeUnderflow)
        message = zh ? `请输入不小于 ${field.min} 的数值。` : `Enter a value of at least ${field.min}.`;
      else if (v.rangeOverflow)
        message = zh ? `请输入不大于 ${field.max} 的数值。` : `Enter a value of at most ${field.max}.`;
      else if (v.stepMismatch) message = zh ? "请输入整数。" : "Enter a whole number.";
    }
  }
  field.setCustomValidity(message);
}
export function LocalizedForm(props: ComponentPropsWithRef<"form">) {
  const { zh } = useLanguage();
  const invalid = useRef(new Set<Field>());
  useLayoutEffect(() => {
    for (const field of invalid.current) {
      if (field.isConnected) translateViolation(field, zh);
      if (!field.isConnected || field.validity.valid) invalid.current.delete(field);
    }
  });
  return (
    <form
      {...props}
      onInvalidCapture={(e) => {
        if (isField(e.target)) {
          translateViolation(e.target, zh);
          invalid.current.add(e.target);
        }
        props.onInvalidCapture?.(e);
      }}
      onInputCapture={(e) => {
        if (isField(e.target) && invalid.current.delete(e.target)) e.target.setCustomValidity("");
        props.onInputCapture?.(e);
      }}
    />
  );
}
