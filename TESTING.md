# TESTING.md

## UI Testing Overview

This project uses Cypress for UI testing.

Two end-to-end UI tests are included:

1. A **happy path** test that covers the required admin workflow from the assignment specification.
2. A second **editor-focused path** that covers different features from the happy path, especially element editing inside the slideshow editor.

These tests are written so that they can run against a reset backend. Each test creates its own user with a unique email address generated using `Date.now()`, so test data does not conflict across runs.

---

## 1. Happy Path Test

**File:** `cypress/e2e/happy-path.cy.ts`

This test covers the required happy path from the spec.

### Steps covered

1. Open the landing page
2. Register a new user successfully
3. Navigate to the dashboard
4. Create a new presentation successfully
5. Open the presentation editor
6. Update the presentation title successfully
7. Update the presentation thumbnail successfully
8. Add slides successfully
9. Switch between slides successfully using the previous/next arrow controls
10. Delete the presentation successfully
11. Log out successfully
12. Log back in successfully with the same account

### Why this test exists

This test was written to directly satisfy the required **happy path** described in the assignment specification. It verifies that the main user journey through the application works correctly from registration through to authentication, presentation management, slide creation, navigation, deletion, logout, and login again.

### Features covered

- Landing page navigation
- Register flow
- Dashboard access
- Presentation creation
- Presentation title editing
- Presentation thumbnail updating
- Slide creation
- Slide navigation
- Presentation deletion
- Logout
- Login

---

## 2. Editor Elements Path

**File:** `cypress/e2e/editor-elements.cy.ts`

This test covers a second path through the application that uses **different features** from the happy path.

### Steps covered

1. Open the landing page
2. Register a new user successfully
3. Navigate to the dashboard
4. Create a new presentation
5. Open the editor on slide 1
6. Add a text box
7. Edit the text box by double clicking it
8. Delete the text box by right clicking it
9. Add an image element
10. Add a video element
11. Add a code block
12. Edit the code block by double clicking it
13. Attempt to delete the only slide and verify that an error popup appears
14. Add a second slide
15. Verify URL updating when moving to slide 2
16. Open the slide control panel
17. Switch back to slide 1 using the slide panel
18. Verify URL updates back to slide 1

### Why this path was chosen

This second path was chosen because it focuses on the **editor-specific features** of the application rather than the general account and presentation management flow already covered by the happy path.

The happy path already tests:
- registration
- presentation creation
- title/thumbnail updates
- adding slides
- switching slides
- deleting a presentation
- logout/login

So this second path was intentionally designed to cover different and more detailed editor behaviours, especially:
- element creation
- element editing
- element deletion
- right-click interactions
- image/video/code insertion
- slide deletion error handling
- slide control panel usage
- URL updating inside the editor

This makes the second path meaningfully different from the happy path and provides broader coverage of the application.

---

## Notes on Implementation

- Cypress selectors are primarily based on visible button text, modal titles, placeholders, and URL checks.
- The tests use unique emails generated with `Date.now()` so they work with a reset backend.
- Some short waits are included where necessary to allow the UI to finish rendering after async updates.
- For URL checks, the tests validate important path/query fragments such as `/edit/` and `slide=0` or `slide=1`, rather than relying on hard-coded full URLs with fixed IDs.

---

## Summary

Together, the two UI tests cover:

- authentication
- dashboard behaviour
- presentation creation and deletion
- title and thumbnail updates
- slide creation and navigation
- editor element interactions
- error popups
- slide control panel behaviour
- URL updating

This provides coverage for both the main admin workflow and a second editor-specific workflow, as required by the assignment.