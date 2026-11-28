/**
 * Shared-element names for page transitions (React <ViewTransition>): an element with the
 * same name on the old and new page morphs from one to the other during navigation.
 * Names become CSS view-transition-name idents, so keep them to safe characters.
 */
const ident = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "-");

export const dishTransitionName = (restaurantId: string, dishId: string) => `dish-${ident(restaurantId)}-${ident(dishId)}`;

export const restaurantTransitionName = (restaurantId: string) => `restaurant-${ident(restaurantId)}`;
