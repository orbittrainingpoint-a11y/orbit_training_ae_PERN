import type { CourseTrackingContext } from './types';

let currentCourse: CourseTrackingContext | null = null;

export function setCurrentCourse(course: CourseTrackingContext | null) {
  currentCourse = course;
}

export function getCurrentCourse() {
  return currentCourse;
}
