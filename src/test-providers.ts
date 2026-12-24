import { provideZoneChangeDetection } from '@angular/core';

// As of Angular 21 the TestBed defaults to zoneless change detection. These specs
// rely on zone-based auto change detection, matching how the app itself bootstraps
// in main.ts, so opt every TestBed back in.
export default [provideZoneChangeDetection()];
