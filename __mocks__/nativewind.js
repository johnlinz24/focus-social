const React = require('react');

module.exports = {
  styled: (Component) => (props) => React.createElement(Component, props),
};