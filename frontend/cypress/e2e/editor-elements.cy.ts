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

  it('covers editor-specific features beyond the happy path', () => {

    cy.contains('button', 'Add Text').click();
    cy.contains('.ant-modal-title', 'Add Text Box').should('be.visible');

    cy.get('.ant-modal textarea').type('Hello Cypress');
    cy.get('.ant-modal input[role="spinbutton"]').clear().type('1.5');
    cy.get('.ant-modal input[placeholder="#fff or #111111"]').clear().type('#ff0000');
    cy.contains('.ant-modal button', 'Save').click();

    cy.contains('Hello Cypress').should('be.visible');
    cy.wait(500);


    cy.get('[class*="slideStage"]').within(() => {
      cy.contains('Hello Cypress')
        .should('be.visible')
        .dblclick({ force: true });
    });

    cy.contains('.ant-modal-title', 'Edit Text Box').should('be.visible');
    cy.get('.ant-modal textarea').clear().type('Edited Cypress Text');
    cy.contains('.ant-modal button', 'Save').click();

    cy.contains('Edited Cypress Text').should('be.visible');
    cy.contains('Hello Cypress').should('not.exist');


    cy.get('[class*="slideStage"]').within(() => {
      cy.contains('Edited Cypress Text')
        .should('be.visible')
        .click({ force: true })
        .trigger('contextmenu', { button: 2, force: true });
    });

    cy.contains('.ant-modal-title', 'Delete this text box?').should('be.visible');
    cy.contains('.ant-modal button', 'Delete').click();

    cy.contains('Edited Cypress Text').should('not.exist');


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


    cy.contains('button', 'Add Video').click();
    cy.contains('.ant-modal-title', 'Add Video').should('be.visible');

    cy.get('.ant-modal input[placeholder="https://www.youtube.com/embed/..."]')
      .type('https://www.youtube.com/embed/dQw4w9WgXcQ');
    cy.get('.ant-modal input[type="checkbox"]').check({ force: true });
    cy.contains('.ant-modal button', 'Save').click();

    cy.get('[class*="slideStage"] iframe').should('exist');

    cy.contains('button', 'Add Code').click();
    cy.contains('.ant-modal-title', 'Add Code').should('be.visible');

    cy.get('.ant-modal textarea').type('print("hello from cypress")');
    cy.get('.ant-modal input[role="spinbutton"]').clear().type('1.2');
    cy.contains('.ant-modal button', 'Save').click();

    cy.contains('print("hello from cypress")').should('be.visible');


    cy.get('[class*="slideStage"]').within(() => {
      cy.contains('print("hello from cypress")')
        .should('be.visible')
        .dblclick({ force: true });
    });

    cy.contains('.ant-modal-title', 'Edit Code').should('be.visible');
    cy.get('.ant-modal textarea').clear().type('def hello():\n    print("edited")');
    cy.contains('.ant-modal button', 'Save').click();

    cy.contains('def hello():').should('be.visible');

    cy.contains('button', 'Delete Slide').click();
    cy.contains('.ant-modal-title', 'Delete this slide?').should('be.visible');
    cy.contains('.ant-modal button', 'Delete').click();

    cy.contains('You cannot delete the only slide').should('be.visible');
    cy.contains('button', 'Close').click();

    cy.contains('button', 'New Slide').click();
    cy.contains('.ant-modal-title', 'Create new slide?').should('be.visible');
    cy.contains('.ant-modal button', 'Create').click();

    cy.url().should('include', 'slide=1');
    cy.contains('Editing presentation').should('contain.text', 'Slide 2 / 2');

    cy.contains('button', 'Slides').click();
    cy.contains('Slide 1').should('be.visible');
    cy.contains('Slide 2').should('be.visible');

    cy.contains('Slide 1').click();
    cy.url().should('include', 'slide=0');
    cy.contains('Editing presentation').should('contain.text', 'Slide 1 / 2');
  });
});