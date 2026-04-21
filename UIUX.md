# UIUX.md

## 1. Design Goals

This project aims to create a simple, intuitive, and efficient online presentation editing tool (Presto). Its core design goals include:

- **Ease of Use**：Users can quickly create and edit presentations without needing to learn complicated operations.
- **Consistency**：Maintain visual and interactive consistency across different pages and components.
- **Efficiency**：Reduce user steps and improve the efficiency of creating and editing slides.
- **Clarity**：The interface information is clearly structured to avoid visual clutter.

The overall design draws inspiration from common tools such as PowerPoint and Canva, enabling users to get started quickly.
---

## 2. Navigation and User Flow

The application adopts a clear single-page application (SPA) structure, and the user flow is as follows:

- Landing Page：Users can choose to log in or register upon entering the system.
- Login / Register Page：User completes authentication.
- Dashboard Page：Users view, create, and manage presentations.
- Editor Page：Users edit slideshow content (adding elements, switching slides, etc.).
- Presentation Page：Users preview or play slideshows.

Navigation Design Principles:

- Each page should have a clear back path (e.g., a Back button).
- Key actions (e.g., New presentation, Add Slide) should be highlighted.
- Avoid multi-level nested navigation; ensure the path is simple and clear.

---

## 3. Visual Design Choices

### Color Scheme

- The primary color scheme uses orange (#faad14 / #f59e0b) as the main color.
- White and light-colored backgrounds are used to enhance readability.
- A gradient background is used to enhance visual hierarchy.


This color scheme can:

- provide a vibrant and positive visual experience
- maintain good contrast and improve readability

### Component Style

- Use rounded corners (border-radius) to enhance the modern feel
- Use box-shadow to enhance the sense of depth
- Maintain a consistent style for buttons (primary / secondary)

### Card Design

The Dashboard uses cards to present the presentation:

- Clear information organization
- Hover feedback (zoom/shadow)
- Quick click access to editing

---

## 4. Responsive Design

This application is responsively designed for different screen sizes, ensuring proper functionality even with a minimum width of **400px**.

### Page Adaptation Strategy

#### Landing Page

- Large screens: Two-column layout (text + display area)
- Small screens: Automatically switches to a single-column layout
- Implemented using CSS Grid + media queries

#### Login / Register Page

- Large screen: Horizontal and horizontal columns (introduction + form)
- Small screen: Vertical layout
- Form width adapts to avoid overflow

#### Dashboard Page

- Use `grid + auto-fill + minmax`
- Switch to single-column layout on small screen devices (<768px)
- Change the header to vertical alignment, and buttons to wrap automatically.

#### Editor Page

The Editor page structure was complex, so the following optimizations were made:

- Below 1280px / 1100px:
- Multi-column layout changed to single column
- Toolbar changed from sidebar to top/bottom arrangement

- Below 768px:
- Buttons changed to vertical arrangement to prevent overflow
- Slide area width adapts

- Below 480px:
- Font size reduced
- Button width increased to 100%
- Controls (arrows, fullscreen buttons) reduced in size and repositioned

### Typography & Spacing

- Use `clamp()` to achieve font adaptation
- Reduce padding and margin on small screens
- Ensure content remains readable within limited space

### Limitations

Although the system runs normally at a width of 400px, the following issues exist:

- The Editor page interaction is somewhat complex.
- The user experience on mobile is not as good as on desktop.
- Multi-element editing appears slightly cramped on small screens.

However, the core functions (adding elements, switching slides, opening panels) are still available.

---

## 5. Usability Considerations

To enhance user experience, the system has been optimized in several aspects:

### Feedback

- Button hover effect
- Loading status after clicking
- Success/error messages (modal/message)

### Clickability

- Larger button size (suitable for mouse and touch)
- Clearly defined operation area

### Forms

- Placeholder text in input fields
- Clear error messages
- Neat form layout

### Editor Interaction

- Double-click to edit elements
- Right-click to delete elements
- Click to display control points (resize/drag)

These designs allow users to manipulate content more intuitively.

---

## 6. Improvements and Limitations

While the current UI/UX meets basic requirements, there are still some areas for improvement:

### Areas for Improvement

- The Editor page could be further simplified on mobile devices (e.g., hiding some tools).
- Add drag-and-drop animation feedback to the Slide panel.
- Add keyboard shortcuts to improve efficiency.
- Add undo/redo functionality.

### Overall Evaluation

The current design performs well in terms of:

- Consistency
- Usability
- Responsive layout

It performs well in this aspect, meeting the UI/UX requirements of the task and providing a relatively smooth user experience.

---

## Summary

This project has created an easy-to-use and fully functional presentation editing tool through a unified visual style, clear navigation structure, and responsive design. The system runs normally on both desktop and mobile devices, balancing usability and visual experience.