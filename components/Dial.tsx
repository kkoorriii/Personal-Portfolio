"use client";

import { motion } from "framer-motion";

type DialProps = {
  value: number;
  onChange: (val: number) => void;
};

const ITEM_HEIGHT = 50;

export default function Dial({ value, onChange }: DialProps) {
  const numbers = Array.from({ length: 10 }, (_, i) => i);

  return (
    <div className="relative h-40 w-20 overflow-hidden rounded-xl border bg-gray-900 text-white flex items-center justify-center shadow-lg">
      
      {/* Highlight window */}
      <div className="absolute h-12 w-full border-y-2 border-white/50 pointer-events-none z-10" />

      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        onDragEnd={(e, info) => {
          const delta = info.offset.y / ITEM_HEIGHT;
          let newValue = Math.round(value - delta);
          newValue = (newValue + 10) % 10;
          onChange(newValue);
        }}
        animate={{ y: -value * ITEM_HEIGHT }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        className="flex flex-col items-center"
      >
        {numbers.map((num) => (
          <div
            key={num}
            className="h-[50px] flex items-center justify-center text-2xl font-mono"
          >
            {num}
          </div>
        ))}
      </motion.div>
    </div>
  );
}