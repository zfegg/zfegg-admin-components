<?php

declare(strict_types=1);

namespace AppTest\Handler;

use App\Handler\PingHandler;
use Laminas\Diactoros\Response\JsonResponse;
use PHPUnit\Framework\TestCase;
use Prophecy\PhpUnit\ProphecyTrait;
use Psr\Http\Message\ServerRequestInterface;

use Zfegg\ExpressiveTest\Helper\MakeHttpRequestTrait;
use Zfegg\ExpressiveTest\Helper\SetupApplicationTrait;
use function json_decode;

class PingHandlerTest extends TestCase
{
    use ProphecyTrait;
    use SetupApplicationTrait;
    use MakeHttpRequestTrait;

    public function testApi(): void
    {
        $this->get('/api/ping')->assertOk();
    }

    public function testResponse(): void
    {
        $pingHandler = new PingHandler();
        $response    = $pingHandler->handle(
            $this->prophesize(ServerRequestInterface::class)->reveal()
        );

        $json = json_decode((string) $response->getBody());

        $this->assertInstanceOf(JsonResponse::class, $response);
        $this->assertTrue(isset($json->ack));
    }
}
