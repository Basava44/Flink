import { useInView } from "../hooks/useInView";

// Literal class names so Tailwind picks them up; index staggers siblings
const DELAYS = ["delay-0", "delay-75", "delay-150", "delay-200", "delay-300"];

function Reveal({ children, index = 0, className = "" }) {
  const [ref, visible] = useInView();

  return (
    <div
      ref={ref}
      className={`motion-safe:transition-all motion-safe:duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${DELAYS[index] ?? ""} ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default Reveal;
