import styles from "./goal-loading-animation.module.css";

const animationVideo = "/videos/goal-loading-loop.webm";
const animationPoster = "/videos/goal-loading-poster.png";

export function GoalLoadingAnimation() {
  return (
    <div className={styles.loaderWrapper} aria-hidden="true">
      <video
        className={styles.video}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        poster={animationPoster}
      >
        <source src={animationVideo} type="video/webm" />
        <img className={styles.still} src={animationPoster} alt="" />
      </video>
      <img className={styles.reducedMotionStill} src={animationPoster} alt="" />
    </div>
  );
}

export function GoalLoadingScreen({ description }: { description?: string }) {
  return (
    <main
      className="grid min-h-[55vh] place-items-center"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={description ? `Cargando: ${description}` : "Cargando"}
    >
      <div className="grid justify-items-center gap-1 text-center">
        <GoalLoadingAnimation />
        <p className="text-foreground text-base font-semibold">Cargando</p>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </div>
    </main>
  );
}
