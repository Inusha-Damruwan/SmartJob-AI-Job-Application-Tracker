import { Injectable } from '@angular/core';
import { Profile } from '../models/profile.model';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private profile: Profile | null = null;
  private readonly storageKey = 'smartjob_profile';

  constructor() { }

  /**
   * Returns a copy of the stored profile or null if none is saved.
   */
  getProfile(): Profile | null {
    if (this.profile) {
      return { ...this.profile };
    }

    const raw = localStorage.getItem(this.storageKey);
    if (!raw) { return null; }

    try {
      const parsed = JSON.parse(raw) as Profile;
      this.profile = parsed;
      return { ...this.profile };
    } catch {
      return null;
    }
  }

  /**
   * Saves the provided profile (stored in-memory).
   */
  saveProfile(profile: Profile): void {
    this.profile = { ...profile };
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.profile));
    } catch {
      // ignore localStorage errors (e.g., quota), profile remains in memory
    }
  }
}
