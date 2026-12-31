'use client';
import {createElement, forwardRef, useEffect, useImperativeHandle, useRef} from 'react';
import type {ReactNode, CSSProperties} from 'react';
import type {GbaMaskElement, Input, Settings} from '../gba-mask.js';
import '../gba-mask.js';

export interface GbaMaskProps {
  children?: ReactNode;
  page?: boolean;
  bare?: boolean;
  swipe?: boolean;
  noKeyboard?: boolean;
  storageKey?: string;
  className?: string;
  style?: CSSProperties;
  onInput?: (input: Input) => void;
  onSettings?: (settings: Settings) => void;
  onSuspendedChange?: (paused: boolean) => void;
}

/** Uses the same custom element and slots as the plain HTML entry. */
const GbaMask = forwardRef<GbaMaskElement, GbaMaskProps>(function GbaMask(props, ref) {
  const {page, bare, swipe, noKeyboard, storageKey, className, style, children,
    onInput, onSettings, onSuspendedChange} = props;
  const element = useRef<GbaMaskElement>(null);
  useImperativeHandle(ref, () => element.current!, []);
  useEffect(() => {
    const host = element.current!;
    const events = new AbortController();
    const options = {signal: events.signal};
    host.addEventListener('gba-input', e => onInput?.(e.detail), options);
    host.addEventListener('gba-settings', e => onSettings?.(e.detail), options);
    host.addEventListener('gba-pause', () => onSuspendedChange?.(true), options);
    host.addEventListener('gba-resume', () => onSuspendedChange?.(false), options);
    return () => events.abort();
  }, [onInput, onSettings, onSuspendedChange]);
  return createElement('gba-mask', {
    ref: element, class: className, style, 'storage-key': storageKey,
    page: page ? '' : undefined, bare: bare ? '' : undefined,
    swipe: swipe ? '' : undefined, 'no-keyboard': noKeyboard ? '' : undefined
  }, children);
});
export default GbaMask;
