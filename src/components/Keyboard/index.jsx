import React, { useCallback, useEffect, useRef, useState } from 'react'
import { FiSun, FiSearch, FiMic, FiMoon } from 'react-icons/fi'
import {
    IoPlaySkipBack,
    IoPlay,
    IoPlaySkipForward,
    IoVolumeMute,
    IoVolumeMedium,
    IoVolumeHigh,
} from 'react-icons/io5'
import './styles.scss'

const SHIFT_MAP_ANSI = {
    '`': '~',
    '1': '!',
    '2': '@',
    '3': '#',
    '4': '$',
    '5': '%',
    '6': '^',
    '7': '&',
    '8': '*',
    '9': '(',
    '0': ')',
    '-': '_',
    '=': '+',
    '[': '{',
    ']': '}',
    '\\': '|',
    ';': ':',
    "'": '"',
    ',': '<',
    '.': '>',
    '/': '?',
}

const SHIFT_MAP_ISO = {
    ...SHIFT_MAP_ANSI,
    '§': '±',
    '3': '£',
    '#': '~',
}

const MissionControlIcon = () => (
    <span className='mc-glyph' aria-hidden='true'>
        <span />
        <span />
        <span />
    </span>
)

const FUNCTION_KEYS = [
    { id: 'F1', label: 'f1', icon: <FiSun /> },
    { id: 'F2', label: 'f2', icon: <FiSun /> },
    { id: 'F3', label: 'f3', icon: <MissionControlIcon /> },
    { id: 'F4', label: 'f4', icon: <FiSearch /> },
    { id: 'F5', label: 'f5', icon: <FiMic /> },
    { id: 'F6', label: 'f6', icon: <FiMoon /> },
    { id: 'F7', label: 'f7', icon: <IoPlaySkipBack /> },
    { id: 'F8', label: 'f8', icon: <IoPlay /> },
    { id: 'F9', label: 'f9', icon: <IoPlaySkipForward /> },
    { id: 'F10', label: 'f10', icon: <IoVolumeMute /> },
    { id: 'F11', label: 'f11', icon: <IoVolumeMedium /> },
    { id: 'F12', label: 'f12', icon: <IoVolumeHigh /> },
]

const CODE_TO_KEY_ID = {
    Escape: 'Escape',
    F1: 'F1',
    F2: 'F2',
    F3: 'F3',
    F4: 'F4',
    F5: 'F5',
    F6: 'F6',
    F7: 'F7',
    F8: 'F8',
    F9: 'F9',
    F10: 'F10',
    F11: 'F11',
    F12: 'F12',
    Backquote: '`',
    IntlBackslash: '§',
    Digit1: '1',
    Digit2: '2',
    Digit3: '3',
    Digit4: '4',
    Digit5: '5',
    Digit6: '6',
    Digit7: '7',
    Digit8: '8',
    Digit9: '9',
    Digit0: '0',
    Minus: '-',
    Equal: '=',
    Backspace: 'Backspace',
    Delete: 'Backspace',
    Tab: 'Tab',
    KeyQ: 'q',
    KeyW: 'w',
    KeyE: 'e',
    KeyR: 'r',
    KeyT: 't',
    KeyY: 'y',
    KeyU: 'u',
    KeyI: 'i',
    KeyO: 'o',
    KeyP: 'p',
    BracketLeft: '[',
    BracketRight: ']',
    Backslash: '\\',
    CapsLock: 'CapsLock',
    KeyA: 'a',
    KeyS: 's',
    KeyD: 'd',
    KeyF: 'f',
    KeyG: 'g',
    KeyH: 'h',
    KeyJ: 'j',
    KeyK: 'k',
    KeyL: 'l',
    Semicolon: ';',
    Quote: "'",
    Enter: 'Enter',
    NumpadEnter: 'Enter',
    ShiftLeft: 'ShiftLeft',
    ShiftRight: 'ShiftRight',
    KeyZ: 'z',
    KeyX: 'x',
    KeyC: 'c',
    KeyV: 'v',
    KeyB: 'b',
    KeyN: 'n',
    KeyM: 'm',
    Comma: ',',
    Period: '.',
    Slash: '/',
    ControlLeft: 'Control',
    ControlRight: 'Control',
    AltLeft: 'AltLeft',
    AltRight: 'AltRight',
    MetaLeft: 'MetaLeft',
    MetaRight: 'MetaRight',
    Space: 'Space',
    ArrowLeft: 'ArrowLeft',
    ArrowUp: 'ArrowUp',
    ArrowDown: 'ArrowDown',
    ArrowRight: 'ArrowRight',
}

const FN_KEY_SET = new Set([
    'F1', 'F2', 'F3', 'F4', 'F5', 'F6',
    'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
])

const Keyboard = ({
    isOn,
    onTogglePower,
    setText,
    text,
    finish = 'midnight',
    layout = 'ansi',
    legendStyle = 'lowercase',
    soundEnabled = true,
    heatmapEnabled = false,
    keyCounts = {},
    nextExpectedChar = null,
    textareaRef,
    onAdjustBrightness,
    onKeyActivity,
    onNotify,
}) => {
    const [isCaps, setIsCaps] = useState(false)
    const [isShift, setIsShift] = useState(false)
    const [physicalShift, setPhysicalShift] = useState(false)
    const [isCmd, setIsCmd] = useState(false)
    const [physicalCmd, setPhysicalCmd] = useState(false)
    const [pressedKeys, setPressedKeys] = useState({})

    const audioCtxRef = useRef(null)

    const currentStr = Array.isArray(text) ? text.join('') : String(text ?? '')
    const effectiveShift = isShift || physicalShift
    const effectiveCmd = isCmd || physicalCmd
    const upperActive = isCaps !== effectiveShift
    const activeShiftMap = layout === 'iso' ? SHIFT_MAP_ISO : SHIFT_MAP_ANSI

    const playSwitchSound = useCallback((type = 'standard', phase = 'down') => {
        if (!soundEnabled) return
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext
            if (!AudioCtx) return
            if (!audioCtxRef.current) {
                audioCtxRef.current = new AudioCtx()
            }
            const ctx = audioCtxRef.current
            if (ctx.state === 'suspended') {
                ctx.resume()
            }

            const now = ctx.currentTime
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()

            const isHeavy = type === 'space' || type === 'return' || type === 'delete'
            const baseFreq = isHeavy
                ? phase === 'down' ? 145 : 185
                : phase === 'down' ? 260 : 330

            osc.type = 'triangle'
            osc.frequency.setValueAtTime(baseFreq, now)
            osc.frequency.exponentialRampToValueAtTime(65, now + 0.028)

            const peak = phase === 'down' ? (isHeavy ? 0.14 : 0.095) : 0.045
            gain.gain.setValueAtTime(peak, now)
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03)

            osc.connect(gain)
            gain.connect(ctx.destination)
            osc.start(now)
            osc.stop(now + 0.032)
        } catch {
            // Ignore audio block if browser prevents playback before interaction
        }
    }, [soundEnabled])

    const latestRef = useRef({
        currentStr,
        upperActive,
        effectiveShift,
        effectiveCmd,
        activeShiftMap,
        setText,
        textareaRef,
        onAdjustBrightness,
        onKeyActivity,
        onNotify,
        playSwitchSound,
    })
    latestRef.current = {
        currentStr,
        upperActive,
        effectiveShift,
        effectiveCmd,
        activeShiftMap,
        setText,
        textareaRef,
        onAdjustBrightness,
        onKeyActivity,
        onNotify,
        playSwitchSound,
    }

    const executeCommandShortcut = (lowerKey) => {
        const { currentStr: str, setText: updateText, textareaRef: ref, onNotify: notify } = latestRef.current
        const el = ref?.current
        if (lowerKey === 'a') {
            if (el) {
                el.focus()
                el.setSelectionRange(0, str.length)
            }
            notify?.('⌘A — Selected All')
            return true
        }
        if (lowerKey === 'c') {
            const selected =
                el && typeof el.selectionStart === 'number' && el.selectionStart !== el.selectionEnd
                    ? str.slice(el.selectionStart, el.selectionEnd)
                    : str
            if (selected && navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(selected).catch(() => {})
            }
            notify?.('⌘C — Copied to Clipboard')
            return true
        }
        if (lowerKey === 'x') {
            if (el && typeof el.selectionStart === 'number' && el.selectionStart !== el.selectionEnd) {
                const start = el.selectionStart
                const end = el.selectionEnd
                const selected = str.slice(start, end)
                if (navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText(selected).catch(() => {})
                }
                updateText(str.slice(0, start) + str.slice(end))
                requestAnimationFrame(() => {
                    el.focus()
                    el.setSelectionRange(start, start)
                })
            } else {
                if (str && navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText(str).catch(() => {})
                }
                updateText('')
            }
            notify?.('⌘X — Cut to Clipboard')
            return true
        }
        return false
    }

    const insertAtCursor = (val, keyId = val, soundType = 'standard') => {
        const { currentStr: str, setText: updateText, textareaRef: ref, onKeyActivity: track, playSwitchSound: play } = latestRef.current
        play(soundType, 'down')
        track?.(keyId)

        const el = ref?.current
        if (el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
            const start = el.selectionStart
            const end = el.selectionEnd
            const updated = str.slice(0, start) + val + str.slice(end)
            updateText(updated)
            requestAnimationFrame(() => {
                el.focus()
                const nextPos = start + val.length
                el.setSelectionRange(nextPos, nextPos)
            })
        } else {
            updateText(str + val)
        }
        if (isShift) setIsShift(false)
        if (isCmd) setIsCmd(false)
    }

    const handleLetter = (lowerChar) => {
        if (latestRef.current.effectiveCmd) {
            latestRef.current.playSwitchSound('standard', 'down')
            latestRef.current.onKeyActivity?.(lowerChar)
            executeCommandShortcut(lowerChar)
            setIsCmd(false)
            return
        }
        insertAtCursor(
            latestRef.current.upperActive ? lowerChar.toUpperCase() : lowerChar.toLowerCase(),
            lowerChar,
            'standard'
        )
    }

    const handleSymbolOrNumber = (baseChar) => {
        const { effectiveShift: shiftOn, activeShiftMap: map } = latestRef.current
        const target = shiftOn ? (map[baseChar] ?? baseChar) : baseChar
        insertAtCursor(target, baseChar, 'standard')
    }

    const handleDelete = () => {
        const { currentStr: str, setText: updateText, textareaRef: ref, onKeyActivity: track, playSwitchSound: play, effectiveCmd: cmdOn, onNotify: notify } = latestRef.current
        play('delete', 'down')
        track?.('Backspace')

        if (cmdOn) {
            updateText('')
            setIsCmd(false)
            notify?.('⌘⌫ — Cleared Text')
            return
        }

        const el = ref?.current
        if (el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
            const start = el.selectionStart
            const end = el.selectionEnd
            if (start !== end) {
                const updated = str.slice(0, start) + str.slice(end)
                updateText(updated)
                requestAnimationFrame(() => {
                    el.focus()
                    el.setSelectionRange(start, start)
                })
                return
            }
            if (start > 0) {
                const updated = str.slice(0, start - 1) + str.slice(start)
                updateText(updated)
                requestAnimationFrame(() => {
                    el.focus()
                    el.setSelectionRange(start - 1, start - 1)
                })
                return
            }
        }
        updateText(str.slice(0, -1))
    }

    const handleReturn = () => {
        insertAtCursor('\n', 'Enter', 'return')
    }

    const handleEscape = () => {
        latestRef.current.playSwitchSound('standard', 'down')
        latestRef.current.onKeyActivity?.('Escape')
        setIsShift(false)
        setIsCmd(false)
        textareaRef?.current?.blur()
    }

    const handleFunctionKey = (fnId) => {
        const { onAdjustBrightness: adjBrightness, onNotify: notify, onKeyActivity: track, playSwitchSound: play } = latestRef.current
        play('standard', 'down')
        track?.(fnId)
        if (fnId === 'F1') {
            adjBrightness?.(-15)
            notify?.('Brightness Down')
        } else if (fnId === 'F2') {
            adjBrightness?.(15)
            notify?.('Brightness Up')
        } else {
            notify?.(`${fnId.toLowerCase()} pressed`)
        }
    }

    const moveCaretHorizontally = (delta, keyId) => {
        const { currentStr: str, textareaRef: ref, onKeyActivity: track, playSwitchSound: play } = latestRef.current
        play('standard', 'down')
        track?.(keyId)
        const el = ref?.current
        if (!el) return
        const pos = Math.max(0, Math.min(str.length, (el.selectionStart ?? str.length) + delta))
        requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(pos, pos)
        })
    }

    const moveCaretVertically = (direction, keyId) => {
        const { currentStr: str, textareaRef: ref, onKeyActivity: track, playSwitchSound: play } = latestRef.current
        play('standard', 'down')
        track?.(keyId)
        const el = ref?.current
        if (!el) return
        const caret = el.selectionStart ?? str.length
        const lines = str.split('\n')
        let running = 0
        let lineIdx = 0
        let colIdx = 0

        for (let i = 0; i < lines.length; i += 1) {
            const lineEnd = running + lines[i].length
            if (caret <= lineEnd || i === lines.length - 1) {
                lineIdx = i
                colIdx = Math.max(0, caret - running)
                break
            }
            running = lineEnd + 1
        }

        const targetLineIdx =
            direction === 'up'
                ? Math.max(0, lineIdx - 1)
                : Math.min(lines.length - 1, lineIdx + 1)

        let targetOffset = 0
        for (let i = 0; i < targetLineIdx; i += 1) {
            targetOffset += lines[i].length + 1
        }
        targetOffset += Math.min(colIdx, lines[targetLineIdx].length)

        requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(targetOffset, targetOffset)
        })
    }

    useEffect(() => {
        const resolveKeyId = (e) => {
            if (e.code && CODE_TO_KEY_ID[e.code]) return CODE_TO_KEY_ID[e.code]
            const k = e.key
            if (!k) return null
            const upperK = k.toUpperCase()
            if (FN_KEY_SET.has(upperK)) return upperK
            if (k.length === 1 && /[a-zA-Z]/.test(k)) return k.toLowerCase()
            if (k === ' ') return 'Space'
            return null
        }

        const onKeyDown = (e) => {
            const keyId = resolveKeyId(e)
            if (!keyId) return

            if (FN_KEY_SET.has(keyId)) {
                e.preventDefault()
            }

            if (!e.repeat) {
                const sType =
                    keyId === 'Space'
                        ? 'space'
                        : keyId === 'Enter'
                            ? 'return'
                            : keyId === 'Backspace'
                                ? 'delete'
                                : 'standard'
                latestRef.current.playSwitchSound(sType, 'down')
                latestRef.current.onKeyActivity?.(keyId)
                if (FN_KEY_SET.has(keyId)) {
                    handleFunctionKey(keyId)
                }
            }

            setPressedKeys((prev) => (prev[keyId] ? prev : { ...prev, [keyId]: true }))

            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift') {
                setPhysicalShift(true)
            }
            if (e.code === 'MetaLeft' || e.code === 'MetaRight' || e.key === 'Meta') {
                setPhysicalCmd(true)
            }

            if (e.getModifierState && e.getModifierState('CapsLock')) {
                setIsCaps(true)
            } else if (e.code === 'CapsLock') {
                setIsCaps((prev) => !prev)
            }

            const activeTag = document.activeElement?.tagName
            const isTypingInTextarea =
                document.activeElement === latestRef.current.textareaRef?.current ||
                activeTag === 'TEXTAREA' ||
                activeTag === 'INPUT'

            if (isTypingInTextarea) return

            if (e.metaKey || e.ctrlKey) {
                if (keyId.length === 1 && ['a', 'c', 'x'].includes(keyId)) {
                    e.preventDefault()
                    executeCommandShortcut(keyId)
                }
                return
            }

            if (e.altKey) return

            if (keyId.length === 1 && /[a-z]/.test(keyId)) {
                e.preventDefault()
                handleLetter(keyId)
            } else if (Object.prototype.hasOwnProperty.call(latestRef.current.activeShiftMap, keyId)) {
                e.preventDefault()
                handleSymbolOrNumber(keyId)
            } else if (keyId === 'Space') {
                e.preventDefault()
                insertAtCursor(' ', 'Space', 'space')
            } else if (keyId === 'Backspace') {
                e.preventDefault()
                handleDelete()
            } else if (keyId === 'Enter') {
                e.preventDefault()
                handleReturn()
            } else if (keyId === 'Tab') {
                e.preventDefault()
                insertAtCursor('\t', 'Tab', 'standard')
            } else if (keyId === 'Escape') {
                e.preventDefault()
                handleEscape()
            } else if (keyId === 'ArrowLeft') {
                e.preventDefault()
                moveCaretHorizontally(-1, 'ArrowLeft')
            } else if (keyId === 'ArrowRight') {
                e.preventDefault()
                moveCaretHorizontally(1, 'ArrowRight')
            } else if (keyId === 'ArrowUp') {
                e.preventDefault()
                moveCaretVertically('up', 'ArrowUp')
            } else if (keyId === 'ArrowDown') {
                e.preventDefault()
                moveCaretVertically('down', 'ArrowDown')
            }
        }

        const onKeyUp = (e) => {
            const keyId = resolveKeyId(e)
            if (keyId) {
                const sType =
                    keyId === 'Space'
                        ? 'space'
                        : keyId === 'Enter'
                            ? 'return'
                            : keyId === 'Backspace'
                                ? 'delete'
                                : 'standard'
                latestRef.current.playSwitchSound(sType, 'up')
                setPressedKeys((prev) => {
                    if (!prev[keyId]) return prev
                    const next = { ...prev }
                    delete next[keyId]
                    return next
                })
            }

            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift') {
                setPhysicalShift(false)
            }
            if (e.code === 'MetaLeft' || e.code === 'MetaRight' || e.key === 'Meta') {
                setPhysicalCmd(false)
            }

            if (e.getModifierState) {
                setIsCaps(e.getModifierState('CapsLock'))
            }
        }

        const onWindowBlur = () => {
            setPressedKeys({})
            setPhysicalShift(false)
            setPhysicalCmd(false)
        }

        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('keyup', onKeyUp)
        window.addEventListener('blur', onWindowBlur)
        return () => {
            window.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('keyup', onKeyUp)
            window.removeEventListener('blur', onWindowBlur)
        }
    }, [])

    const isPressed = (keyId) => Boolean(pressedKeys[keyId])

    const maxHeat = heatmapEnabled
        ? Math.max(1, ...Object.values(keyCounts))
        : 1

    const getHeatStyle = (keyId) => {
        if (!heatmapEnabled || !keyCounts[keyId]) return undefined
        const intensity = Math.min(1, keyCounts[keyId] / maxHeat)
        return {
            '--heat-opacity': (0.18 + intensity * 0.62).toFixed(2),
        }
    }

    const isExpectedKey = (keyId) => {
        if (!nextExpectedChar) return false
        if (nextExpectedChar === ' ' && keyId === 'Space') return true
        if (nextExpectedChar === '\n' && keyId === 'Enter') return true
        if (nextExpectedChar.toLowerCase() === keyId) return true
        if (activeShiftMap[keyId] === nextExpectedChar) return true
        return false
    }

    const getModifierText = (word, symbol) => {
        if (legendStyle === 'minimal') return symbol
        if (legendStyle === 'uppercase') return word.toUpperCase()
        return word.toLowerCase()
    }

    const numberRowKeys = layout === 'iso'
        ? ['§', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=']
        : ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=']

    const renderDualKey = (baseChar) => {
        const shiftedChar = activeShiftMap[baseChar]
        return (
            <button
                key={baseChar}
                type='button'
                style={getHeatStyle(baseChar)}
                className={`default-btn dual-btn ${isOn ? 'active' : ''} ${isPressed(baseChar) ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts[baseChar] ? 'has-heat' : ''} ${isExpectedKey(baseChar) ? 'next-target' : ''}`}
                onClick={() => handleSymbolOrNumber(baseChar)}
            >
                <span className={`legend-top ${effectiveShift ? 'legend-active' : ''}`}>{shiftedChar}</span>
                <span className={`legend-bottom ${!effectiveShift ? 'legend-active' : ''}`}>{baseChar}</span>
            </button>
        )
    }

    return (
        <div className={`keyboard finish-${finish} layout-${layout} legend-${legendStyle} ${isOn ? 'keyboard-on' : ''}`}>
            <div className='keyboard-inner'>
                {/* Row 0: Function Row + Touch ID */}
                <div className='zero'>
                    <button
                        type='button'
                        style={getHeatStyle('Escape')}
                        className={`default-btn fn-row-btn esc-btn ${isOn ? 'active' : ''} ${isPressed('Escape') ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts.Escape ? 'has-heat' : ''}`}
                        onClick={handleEscape}
                    >
                        {getModifierText('esc', '⎋')}
                    </button>

                    {FUNCTION_KEYS.map((fn) => (
                        <button
                            key={fn.id}
                            type='button'
                            style={getHeatStyle(fn.id)}
                            className={`default-btn fn-row-btn ${isOn ? 'active' : ''} ${isPressed(fn.id) ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts[fn.id] ? 'has-heat' : ''}`}
                            onClick={() => handleFunctionKey(fn.id)}
                            title={fn.label}
                        >
                            <span className='fn-icon'>{fn.icon}</span>
                            <span className='fn-code'>{fn.label}</span>
                        </button>
                    ))}

                    <button
                        type='button'
                        className={`default-btn fn-row-btn touch-id-btn ${isOn ? 'active power-engaged' : ''}`}
                        onClick={() => {
                            playSwitchSound('standard', 'down')
                            onTogglePower?.()
                        }}
                        title='Touch ID / Power'
                        aria-label='Touch ID Power Button'
                    >
                        <span className='touch-id-ring' />
                    </button>
                </div>

                {/* Row 1: Number Row */}
                <div className='one'>
                    {numberRowKeys.map((baseChar) => renderDualKey(baseChar))}
                    <button
                        type='button'
                        style={getHeatStyle('Backspace')}
                        className={`default-btn delete-btn ${isOn ? 'active' : ''} ${isPressed('Backspace') ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts.Backspace ? 'has-heat' : ''}`}
                        onClick={handleDelete}
                    >
                        {getModifierText('delete', '⌫')}
                    </button>
                </div>

                {/* Row 2: QWERTY */}
                <div className='two'>
                    <button
                        type='button'
                        style={getHeatStyle('Tab')}
                        className={`default-btn tab-btn ${isOn ? 'active' : ''} ${isPressed('Tab') ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts.Tab ? 'has-heat' : ''}`}
                        onClick={() => insertAtCursor('\t', 'Tab', 'standard')}
                    >
                        {getModifierText('tab', '⇥')}
                    </button>
                    {['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'].map((ch) => (
                        <button
                            key={ch}
                            type='button'
                            style={getHeatStyle(ch)}
                            className={`default-btn ${isOn ? 'active' : ''} ${upperActive ? 'text-uppercase' : ''} ${isPressed(ch) ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts[ch] ? 'has-heat' : ''} ${isExpectedKey(ch) ? 'next-target' : ''}`}
                            onClick={() => handleLetter(ch)}
                        >
                            {ch}
                        </button>
                    ))}
                    {renderDualKey('[')}
                    {renderDualKey(']')}
                    {layout === 'ansi' ? (
                        renderDualKey('\\')
                    ) : (
                        <button
                            type='button'
                            style={getHeatStyle('Enter')}
                            className={`default-btn return-btn iso-return-top ${isOn ? 'active' : ''} ${isPressed('Enter') ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts.Enter ? 'has-heat' : ''} ${isExpectedKey('\n') ? 'next-target' : ''}`}
                            onClick={handleReturn}
                        >
                            {getModifierText('return', '⏎')}
                        </button>
                    )}
                </div>

                {/* Row 3: Home Row */}
                <div className='three'>
                    <button
                        type='button'
                        style={getHeatStyle('CapsLock')}
                        className={`default-btn caps-btn ${isOn ? 'active' : ''} ${isCaps ? 'caps-engaged' : ''} ${isPressed('CapsLock') ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts.CapsLock ? 'has-heat' : ''}`}
                        onClick={() => {
                            playSwitchSound('standard', 'down')
                            setIsCaps((prev) => !prev)
                        }}
                    >
                        <span className={`caps-led ${isCaps ? 'text-upper' : ''}`} aria-hidden='true' />
                        <span className='caps-label'>{getModifierText('caps lock', '⇪')}</span>
                    </button>
                    {['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'].map((ch) => (
                        <button
                            key={ch}
                            type='button'
                            style={getHeatStyle(ch)}
                            className={`default-btn ${isOn ? 'active' : ''} ${upperActive ? 'text-uppercase' : ''} ${isPressed(ch) ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts[ch] ? 'has-heat' : ''} ${isExpectedKey(ch) ? 'next-target' : ''}`}
                            onClick={() => handleLetter(ch)}
                        >
                            {ch}
                        </button>
                    ))}
                    {renderDualKey(';')}
                    {renderDualKey("'")}
                    {layout === 'iso' && renderDualKey('#')}
                    <button
                        type='button'
                        style={getHeatStyle('Enter')}
                        className={`default-btn return-btn ${layout === 'iso' ? 'iso-return-bottom' : ''} ${isOn ? 'active' : ''} ${isPressed('Enter') ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts.Enter ? 'has-heat' : ''} ${isExpectedKey('\n') ? 'next-target' : ''}`}
                        onClick={handleReturn}
                    >
                        {layout === 'iso' ? '⏎' : getModifierText('return', '⏎')}
                    </button>
                </div>

                {/* Row 4: Bottom Alpha Row */}
                <div className='four'>
                    <button
                        type='button'
                        style={getHeatStyle('ShiftLeft')}
                        className={`default-btn shift-btn ${layout === 'iso' ? 'iso-shift-left' : ''} ${isOn ? 'active' : ''} ${effectiveShift ? 'caps-engaged' : ''} ${isPressed('ShiftLeft') ? 'is-pressed' : ''}`}
                        onClick={() => {
                            playSwitchSound('standard', 'down')
                            setIsShift((prev) => !prev)
                        }}
                    >
                        {getModifierText('shift', '⇧')}
                    </button>
                    {layout === 'iso' && renderDualKey('`')}
                    {['z', 'x', 'c', 'v', 'b', 'n', 'm'].map((ch) => (
                        <button
                            key={ch}
                            type='button'
                            style={getHeatStyle(ch)}
                            className={`default-btn ${isOn ? 'active' : ''} ${upperActive ? 'text-uppercase' : ''} ${isPressed(ch) ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts[ch] ? 'has-heat' : ''} ${isExpectedKey(ch) ? 'next-target' : ''}`}
                            onClick={() => handleLetter(ch)}
                        >
                            {ch}
                        </button>
                    ))}
                    {renderDualKey(',')}
                    {renderDualKey('.')}
                    {renderDualKey('/')}
                    <button
                        type='button'
                        style={getHeatStyle('ShiftRight')}
                        className={`default-btn shift-btn ${isOn ? 'active' : ''} ${effectiveShift ? 'caps-engaged' : ''} ${isPressed('ShiftRight') ? 'is-pressed' : ''}`}
                        onClick={() => {
                            playSwitchSound('standard', 'down')
                            setIsShift((prev) => !prev)
                        }}
                    >
                        {getModifierText('shift', '⇧')}
                    </button>
                </div>

                {/* Row 5: Bottom Modifiers + Inverted-T Arrows */}
                <div className='five'>
                    <button
                        type='button'
                        className={`default-btn fn-btn ${isOn ? 'active' : ''}`}
                        onClick={() => {
                            playSwitchSound('standard', 'down')
                            onAdjustBrightness?.(15)
                        }}
                        title='Adjust brightness'
                    >
                        {getModifierText('fn', '🌐')}
                    </button>
                    <button
                        type='button'
                        className={`default-btn ctrl-btn ${isOn ? 'active' : ''} ${isPressed('Control') ? 'is-pressed' : ''}`}
                    >
                        {getModifierText('control', '⌃')}
                    </button>
                    <button
                        type='button'
                        className={`default-btn alt-btn ${isOn ? 'active' : ''} ${isPressed('AltLeft') ? 'is-pressed' : ''}`}
                    >
                        {getModifierText('option', '⌥')}
                    </button>
                    <button
                        type='button'
                        className={`default-btn cmd-btn ${isOn ? 'active' : ''} ${effectiveCmd ? 'caps-engaged' : ''} ${isPressed('MetaLeft') ? 'is-pressed' : ''}`}
                        onClick={() => {
                            playSwitchSound('standard', 'down')
                            setIsCmd((prev) => !prev)
                        }}
                    >
                        {getModifierText('command', '⌘')}
                    </button>
                    <button
                        type='button'
                        style={getHeatStyle('Space')}
                        className={`default-btn space-btn ${isOn ? 'active' : ''} ${isPressed('Space') ? 'is-pressed' : ''} ${heatmapEnabled && keyCounts.Space ? 'has-heat' : ''} ${isExpectedKey(' ') ? 'next-target' : ''}`}
                        onClick={() => insertAtCursor(' ', 'Space', 'space')}
                    >
                        {legendStyle === 'minimal' ? '' : getModifierText('space', '')}
                    </button>
                    <button
                        type='button'
                        className={`default-btn cmd-btn ${isOn ? 'active' : ''} ${effectiveCmd ? 'caps-engaged' : ''} ${isPressed('MetaRight') ? 'is-pressed' : ''}`}
                        onClick={() => {
                            playSwitchSound('standard', 'down')
                            setIsCmd((prev) => !prev)
                        }}
                    >
                        {getModifierText('command', '⌘')}
                    </button>
                    <button
                        type='button'
                        className={`default-btn alt-btn ${isOn ? 'active' : ''} ${isPressed('AltRight') ? 'is-pressed' : ''}`}
                    >
                        {getModifierText('option', '⌥')}
                    </button>

                    <div className='arrow-cluster' aria-label='Arrow keys'>
                        <button
                            type='button'
                            className={`default-btn arrow-btn arrow-left ${isOn ? 'active' : ''} ${isPressed('ArrowLeft') ? 'is-pressed' : ''}`}
                            onClick={() => moveCaretHorizontally(-1, 'ArrowLeft')}
                            aria-label='Left arrow'
                        >
                            ←
                        </button>
                        <div className='arrow-mid'>
                            <button
                                type='button'
                                className={`default-btn arrow-btn arrow-up ${isOn ? 'active' : ''} ${isPressed('ArrowUp') ? 'is-pressed' : ''}`}
                                onClick={() => moveCaretVertically('up', 'ArrowUp')}
                                aria-label='Up arrow'
                            >
                                ↑
                            </button>
                            <button
                                type='button'
                                className={`default-btn arrow-btn arrow-down ${isOn ? 'active' : ''} ${isPressed('ArrowDown') ? 'is-pressed' : ''}`}
                                onClick={() => moveCaretVertically('down', 'ArrowDown')}
                                aria-label='Down arrow'
                            >
                                ↓
                            </button>
                        </div>
                        <button
                            type='button'
                            className={`default-btn arrow-btn arrow-right ${isOn ? 'active' : ''} ${isPressed('ArrowRight') ? 'is-pressed' : ''}`}
                            onClick={() => moveCaretHorizontally(1, 'ArrowRight')}
                            aria-label='Right arrow'
                        >
                            →
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Keyboard