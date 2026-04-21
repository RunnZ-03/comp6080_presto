/// <reference types="cypress" />

describe('Presto happy path', () => {
  const email = `zirun_${Date.now()}@test.com`;
  const password = 'Password123!';
  const initialTitle = 'My First Deck';
  const updatedTitle = 'Updated Deck Title';

  beforeEach(() => {
    cy.visit('/');
  });

  it('registers creates presentation updates title and thumbnail adds slides switches slides deletes presentation logs out and logs back in', () => {
    cy.contains('Sign up').click();
    cy.url().should('include', '/register');

    cy.get('input[placeholder="Please input your email"]').type(email);
    cy.get('input[placeholder="Please input your password"]').type(password);
    cy.get('input[placeholder="Please confirm your password"]').type(password);
    cy.get('input[placeholder="Please input your name"]').type('Zirun');
    cy.contains('button', 'Register').click();

    cy.url().should('include', '/dashboard');

    cy.contains('button', 'New presentation').click();
    cy.get('.ant-modal').should('be.visible');
    cy.get('.ant-modal input').first().type(initialTitle);
    cy.get('.ant-modal textarea').type('Deck created by Cypress');
    cy.contains('.ant-modal button', 'Create').click();

    cy.contains(initialTitle).should('exist');
    cy.contains(initialTitle).click();
    cy.url().should('include', '/edit/');

    cy.contains('button', 'Edit Title').click();
    cy.get('.ant-modal').should('be.visible');
    cy.get('.ant-modal input').clear().type(updatedTitle);
    cy.contains('.ant-modal button', 'Save').click();
    cy.contains(updatedTitle).should('exist');

    cy.contains('button', 'Update Thumbnail').click();
    cy.get('.ant-modal').should('be.visible');
    cy.get('.ant-modal input[type="file"]').selectFile(
      {
        contents: Cypress.Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WnR4nQAAAAASUVORK5CYII=',
          'base64'
        ),
        fileName: 'thumb.png',
        mimeType: 'image/png',
        lastModified: Date.now(),
      },
      { force: true }
    );
    cy.contains('.ant-modal button', 'Save').click();

    cy.contains('button', 'New Slide').click();
    cy.get('.ant-modal').should('be.visible');
    cy.contains('.ant-modal button', 'Create').click();

    cy.contains('button', 'New Slide').click();
    cy.get('.ant-modal').should('be.visible');
    cy.contains('.ant-modal button', 'Create').click();

    cy.contains('Editing presentation').should('contain.text', 'Slide 3 / 3');

    cy.get('button[aria-label="Previous slide"]').click();
    cy.contains('Editing presentation').should('contain.text', 'Slide 2 / 3');

    cy.get('button[aria-label="Previous slide"]').click();
    cy.contains('Editing presentation').should('contain.text', 'Slide 1 / 3');

    cy.get('button[aria-label="Next slide"]').click();
    cy.contains('Editing presentation').should('contain.text', 'Slide 2 / 3');

    cy.contains('button', 'Delete Presentation').click();
    cy.get('.ant-modal').should('be.visible');
    cy.contains('.ant-modal button', 'Yes').click();

    cy.url().should('include', '/dashboard');
    cy.contains(updatedTitle).should('not.exist');

    cy.contains('button', 'Logout').click();
    cy.url().should('eq', `${Cypress.config().baseUrl}/`);

    cy.contains('Log in').click();
    cy.url().should('include', '/login');

    cy.get('input[placeholder="Please input your email"]').type(email);
    cy.get('input[placeholder="Please input your password"]').type(password);
    cy.contains('button', 'Login').click();

    cy.url().should('include', '/dashboard');
  });
});