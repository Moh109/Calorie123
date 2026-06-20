export default function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-extrabold tracking-tight ${className}`}>
      Moh<span className="text-accent">Cals</span>
    </span>
  );
}
