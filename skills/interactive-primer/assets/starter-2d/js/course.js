// Course outline. Titles live here so the sidebar renders before any lesson
// code is fetched; each lesson is its own lazy chunk.

export const COURSE = {
  name: 'Primer',
  mark: 'Lab',
  // localStorage prefix. Set it ONCE, as data-storage on <html> in index.html:
  // the theme script in <head> needs it before any module loads.
  storage: document.documentElement.dataset.storage || 'primer',
  chapters: [
    {
      title: 'Foundations',
      lessons: [
        { id: 'binary-search', title: 'Binary Search', load: () => import('./lessons/binary-search.js') },
        { id: 'caching', title: 'Caching', load: () => import('./lessons/caching.js') },
      ],
    },
  ],
};

export const allLessons = () => COURSE.chapters.flatMap((c) => c.lessons);
