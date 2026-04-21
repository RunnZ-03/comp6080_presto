/// <reference types="cypress" />

describe('Presto editor elements path', () => {
  const email = `editor_${Date.now()}@test.com`;
  const password = 'Password123!';
  const deckTitle = `Editor Test Deck ${Date.now()}`;

  beforeEach(() => {
    cy.visit('http://localhost:3001');
    cy.contains('Sign up').click();

    cy.get('input[placeholder="Please input your email"]').type(email);
    cy.get('input[placeholder="Please input your password"]').type(password);
    cy.get('input[placeholder="Please confirm your password"]').type(password);
    cy.get('input[placeholder="Please input your name"]').type('Editor User');
    cy.contains('button', 'Register').click();

    cy.url().should('include', '/dashboard');

    cy.contains('button', 'New presentation').click();
    cy.get('.ant-modal').should('be.visible');

    cy.get('.ant-modal input').first().type(deckTitle);
    cy.get('.ant-modal textarea').type('Element path deck');

    cy.contains('.ant-modal button', 'Create').click();

    cy.contains(deckTitle).should('be.visible').click();
    cy.url().should('include', '/edit/');
    cy.url().should('include', 'slide=0');
  });

  it('adds text deletes text with right click and adds an image', () => {
    // Add text
    cy.contains('button', 'Add Text').click();
    cy.contains('.ant-modal-title', 'Add Text Box').should('be.visible');

    cy.get('.ant-modal textarea').type('Hello Cypress');
    cy.get('.ant-modal input[role="spinbutton"]').clear().type('1.5');
    cy.get('.ant-modal input[placeholder="#fff or #111111"]').clear().type('#ff0000');

    cy.contains('.ant-modal button', 'Save').click();

    cy.contains('Hello Cypress').should('be.visible');
    cy.wait(500);

    // Right click the REAL text element inside main editor area, not thumbnail preview
    cy.get('[class*="slideStage"]').within(() => {
      cy.contains('Hello Cypress')
        .should('be.visible')
        .click({ force: true })
        .trigger('contextmenu', { button: 2, force: true });
    });

    cy.contains('.ant-modal-title', 'Delete this text box?').should('be.visible');
    cy.contains('.ant-modal button', 'Delete').click();

    cy.contains('Hello Cypress').should('not.exist');

    // Add image
    cy.contains('button', 'Add Image').click();
    cy.contains('.ant-modal-title', 'Add Image').should('be.visible');

    cy.get('.ant-modal input[type="file"]').selectFile(
      {
        contents: Cypress.Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WnR4nQAAAAASUVORK5CYII=',
          'base64'
        ),
        fileName: 'image.png',
        mimeType: 'image/png',
        lastModified: Date.now(),
      },
      { force: true }
    );

    cy.get('.ant-modal input[placeholder="Describe the image"]').type('tiny test image');
    cy.contains('.ant-modal button', 'Save').click();

    cy.get('[class*="slideStage"] img[alt="tiny test image"]').should('exist');
  });
});