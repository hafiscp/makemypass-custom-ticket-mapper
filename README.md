# MMP Ticket Editor

## Project Overview

The **MMP Ticket Editor** is a powerful, web-based visual tool designed to streamline the creation and configuration of dynamic event passes. It provides an intuitive, canvas-based interface where users can upload a ticket design, visually place and adjust dynamic data fields (like names and ticket codes), and instantly generate the corresponding JSON configuration required for backend ticket generation systems.

The primary goal is to eliminate the tedious and error-prone process of manually calculating pixel coordinates for text and QR codes. With this editor, what you see is what you get, enabling rapid development and design of beautiful, data-driven event passes.

## Core Features

- **Visual Canvas Editor**: A central, interactive canvas displays the uploaded ticket design.
- **Dynamic Overlays**: Placeholders for dynamic text (`{{name}}`, `{{ticket_code}}`) and an "Invite Code" (QR code) are rendered as movable and resizable objects on the canvas.
- **Drag & Drop Repositioning**: In "Drag Mode," users can freely click and drag any field to the perfect position on the ticket.
- **Visual Resizing**:
    - **Invite Code (QR)**: Resize the QR code by dragging its corner handles to fit any design.
    - **Text Fields**: Adjust the maximum width of text fields by dragging a handle on the right edge, automatically updating the `max_len` property to control text wrapping.
- **Intelligent Alignment Guides**: As elements are moved, non-intrusive guidelines appear to help align them with the centers or edges of other elements, ensuring a pixel-perfect layout without restricting movement.
- **Real-time JSON Configuration**: Every visual adjustment on the canvas—be it moving or resizing—instantly updates the JSON configuration previewed at the bottom of the page.
- **Live Preview with Test Data**: Toggle between "Edit Mode" and "Preview Mode" to see how the pass will look with sample data.
- **Mobile-Friendly UX**: The interface is fully responsive, with touch-friendly controls and a compact layout for seamless editing on mobile devices.
- **Theme Customization**: Includes a theme switcher for user preference (Light, Dark, System) and is styled with a modern, vibrant green accent color (`#00ff82`).
- **Export & Copy**: Easily copy the generated JSON to the clipboard or export it as a `.json` file.

## How It Works: The Workflow

1.  **Upload Design**: The user begins by uploading a base image (PNG, JPG) for their event pass. This is the background upon which all dynamic data will be placed.
2.  **Select Orientation**: The user chooses either a "Horizontal" or "Vertical" layout, which loads a default template with predefined fields.
3.  **Edit on Canvas**:
    - The user enters **"Drag Mode"**.
    - They **click and drag** the text fields (`{{name}}`, `{{ticket_code}}`) and the Invite Code placeholder to their desired locations. Alignment guides appear to help with precision.
    - They **resize** the Invite Code or text field widths by dragging the handles.
4.  **Configure in Sidebar**: While editing on the canvas is preferred, the left-hand sidebar provides input fields for manually fine-tuning properties like `font_size`, `font_color`, `position`, and `box_size`.
5.  **Preview with Data**: The user can input sample information in the "Test Data" section and toggle "Preview Mode" to see a live render of the final ticket with the test data applied.
6.  **Export JSON**: Once satisfied, the user can view the complete, real-time JSON output at the bottom of the page. They can use the "Copy JSON" or "Export JSON" buttons to retrieve the configuration for use in the backend system.
