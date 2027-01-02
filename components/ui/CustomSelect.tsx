"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { dropdownMenuVariants } from "@/lib/motion/variants";

export interface CustomSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
  triggerClassName?: string;
  align?: "left" | "right";
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  disabled = false,
  id,
  ariaLabel,
  className = "",
  triggerClassName = "",
  align = "left",
}: CustomSelectProps) {
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const computeDirection = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setOpenUpward(spaceBelow < 260 && spaceAbove > spaceBelow);
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    computeDirection();
    const currentIndex = options.findIndex((opt) => opt.value === value);
    setHighlightedIndex(
      currentIndex >= 0
        ? currentIndex
        : options.findIndex((opt) => !opt.disabled),
    );
    setIsOpen(true);
  }, [disabled, computeDirection, options, value]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setHighlightedIndex(-1);
  }, []);

  const selectOption = useCallback(
    (option: CustomSelectOption) => {
      if (option.disabled) return;
      onChange(option.value);
      closeMenu();
      triggerRef.current?.focus();
    },
    [onChange, closeMenu],
  );

  // Outside click & Escape handling
  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    }

    function handleScrollOrResize() {
      computeDirection();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen, closeMenu, computeDirection]);

  // Keep highlighted option visible inside scrollable list
  useEffect(() => {
    if (!isOpen || highlightedIndex < 0 || !listRef.current) return;
    const item = listRef.current.children[highlightedIndex] as
      | HTMLElement
      | undefined;
    item?.scrollIntoView({ block: "nearest" });
  }, [isOpen, highlightedIndex]);

  function moveHighlight(step: 1 | -1) {
    if (options.length === 0) return;
    let next = highlightedIndex;
    for (let i = 0; i < options.length; i += 1) {
      next = (next + step + options.length) % options.length;
      if (!options[next].disabled) {
        setHighlightedIndex(next);
        return;
      }
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else {
          moveHighlight(1);
        }
        break;
      case "ArrowUp":
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else {
          moveHighlight(-1);
        }
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else if (highlightedIndex >= 0 && options[highlightedIndex]) {
          selectOption(options[highlightedIndex]);
        }
        break;
      case "Escape":
        if (isOpen) {
          event.preventDefault();
          closeMenu();
        }
        break;
      case "Home":
        if (isOpen) {
          event.preventDefault();
          const first = options.findIndex((o) => !o.disabled);
          if (first >= 0) setHighlightedIndex(first);
        }
        break;
      case "End":
        if (isOpen) {
          event.preventDefault();
          for (let i = options.length - 1; i >= 0; i -= 1) {
            if (!options[i].disabled) {
              setHighlightedIndex(i);
              break;
            }
          }
        }
        break;
      case "Tab":
        if (isOpen) {
          closeMenu();
        }
        break;
    }
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        className={`ui-input flex h-11 w-full items-center justify-between gap-2 rounded-xl px-3.5 text-left text-sm font-normal text-text-primary disabled:opacity-60 ${triggerClassName}`}
      >
        <span
          className={`truncate ${
            selectedOption ? "text-text-primary" : "text-text-muted/80"
          }`}
        >
          {selectedOption?.label ?? placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-text-muted transition-transform duration-200 ${
            isOpen ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            data-lenis-prevent
            variants={dropdownMenuVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={`ui-elevated absolute z-50 max-h-60 w-full min-w-[160px] overflow-y-auto rounded-xl p-1.5 ${
              openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
            } ${align === "right" ? "right-0" : "left-0"}`}
          >
            {options.length === 0 ? (
              <li className="px-3 py-2 text-xs text-text-muted">
                No options available
              </li>
            ) : (
              options.map((option, index) => {
                const isSelected = option.value === value;
                const isHighlighted = index === highlightedIndex;

                return (
                  <li
                    key={option.value}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled}
                    onMouseEnter={() => {
                      if (!option.disabled) setHighlightedIndex(index);
                    }}
                    onClick={() => selectOption(option)}
                    className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                      option.disabled
                        ? "cursor-not-allowed text-text-muted/50"
                        : isSelected
                          ? "cursor-pointer bg-primary/10 font-medium text-primary"
                          : isHighlighted
                            ? "cursor-pointer bg-surface-muted text-text-primary"
                            : "cursor-pointer text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                    }`}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && (
                      <Check size={15} className="shrink-0 text-primary" />
                    )}
                  </li>
                );
              })
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
