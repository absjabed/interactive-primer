// Course outline. Titles live here so the sidebar renders before any lesson
// code is fetched; each lesson is its own lazy chunk.

export const COURSE = {
  name: 'How a Fridge',
  mark: 'Works',
  // localStorage prefix. Set it ONCE, as data-storage on <html> in index.html:
  // the theme script in <head> needs it before any module loads.
  storage: document.documentElement.dataset.storage || 'fridge-primer',
  chapters: [
    {
      title: 'The refrigerator',
      lessons: [
        { id: 'keeping-cold', title: 'Keeping Food Cold', load: () => import('./lessons/fridge.js') },
      ],
    },
  ],
};

export const allLessons = () => COURSE.chapters.flatMap((c) => c.lessons);
