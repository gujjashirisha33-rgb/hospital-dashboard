export default function ComingSoon({ title }) {
  return (
    <div className="h-[60vh] grid place-items-center">
      <div className="text-center max-w-sm">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-50 text-teal-600 grid place-items-center text-3xl mb-4">
          ⚒
        </div>
        <h2 className="font-display font-bold text-xl mb-1">{title} is coming soon</h2>
        <p className="text-sm text-ink/60">
          This module hasn't been built yet. It will follow the same CRUD pattern used by
          the other modules in this project.
        </p>
      </div>
    </div>
  );
}
