import { useEffect, useState } from "react";

// Types each word out, holds, deletes it, then moves to the next. `words` must be a stable array.
export function useTypingPlaceholder(words) {
  const [text, setText] = useState(words[0]);
  const [wordIndex, setWordIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const word = words[wordIndex];
    const holding = !deleting && text === word;
    const id = setTimeout(() => {
      if (holding) setDeleting(true);
      else if (deleting && text === "") {
        setDeleting(false);
        setWordIndex((i) => (i + 1) % words.length);
      } else setText(word.slice(0, text.length + (deleting ? -1 : 1)));
    }, holding ? 1600 : deleting ? 40 : 90);
    return () => clearTimeout(id);
  }, [text, deleting, wordIndex, words]);

  return text;
}
