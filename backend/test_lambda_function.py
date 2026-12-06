import base64
import io
import json
import os
import unittest
from unittest.mock import patch

import sys
sys.path.insert(0, os.path.dirname(__file__))
import lambda_function


class LambdaFunctionTests(unittest.TestCase):
    def setUp(self):
        os.environ['AWS_SM_EP'] = 'test-endpoint'
        os.environ['OUT_S3_BUCKET_NAME'] = 'test-bucket'
        os.environ['AWS_REGION'] = 'us-east-1'
        os.environ['ALLOWED_ORIGIN'] = 'https://example.vercel.app'

    def test_accepts_api_gateway_proxy_body(self):
        event = {'body': json.dumps({'data': 'sunset over mountains'})}
        self.assertEqual(lambda_function.parse_request(event), 'sunset over mountains')

    def test_rejects_blank_prompt(self):
        with self.assertRaises(ValueError):
            lambda_function.parse_request({'body': json.dumps({'data': '   '})})

    def test_rejects_invalid_json(self):
        with self.assertRaises(ValueError):
            lambda_function.parse_request({'body': '{bad'})

    def test_parse_response_requires_generated_image(self):
        stream = io.BytesIO(json.dumps({'prompt': 'sunset'}).encode('utf-8'))
        with self.assertRaisesRegex(RuntimeError, 'generated_image'):
            lambda_function.parse_response({'Body': stream})

    def test_lambda_handler_returns_structured_error(self):
        result = lambda_function.lambda_handler({'body': json.dumps({'data': ''})}, None)
        self.assertEqual(result['statusCode'], 400)
        payload = json.loads(result['body'])
        self.assertEqual(payload['code'], 'INVALID_REQUEST')


if __name__ == '__main__':
    unittest.main()
