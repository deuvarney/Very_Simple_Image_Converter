import { Button, Result } from "antd";
import { Component, type ReactNode } from "react";

interface Props {
  title: string;
  description: string;
  action: string;
  children: ReactNode;
}

/** Shows a way back instead of a blank page if rendering crashes. */
export default class ErrorBoundary extends Component<
  Props,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    const { title, description, action, children } = this.props;
    if (!this.state.failed) return children;

    return (
      <main>
        <div role="alert">
          <Result
            status="error"
            title={title}
            subTitle={description}
            extra={
              <Button type="primary" onClick={() => window.location.reload()}>
                {action}
              </Button>
            }
          />
        </div>
      </main>
    );
  }
}
